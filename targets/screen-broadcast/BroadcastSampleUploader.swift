import CoreImage
import CoreMedia
import Foundation
import ImageIO
import ReplayKit

final class BroadcastSampleUploader {
  private static let imageContext = CIContext(options: nil)
  private static let chunkSize = 10 * 1024
  private static let scaleFactor: CGFloat = 2
  private static let jpegQuality: CGFloat = 0.8

  private let connection: BroadcastSocketConnection
  private let serialQueue = DispatchQueue(label: "com.mutualzz.app.broadcast.uploader")
  private let readyLock = NSLock()
  private var ready = false
  private var pendingData: Data?
  private var byteIndex = 0

  init(connection: BroadcastSocketConnection) {
    self.connection = connection
    connection.onSpaceAvailable = { [weak self] in
      self?.serialQueue.async { self?.flush() }
    }
  }

  func send(sample: CMSampleBuffer) {
    guard takeReady() else { return }
    guard let imageBuffer = CMSampleBufferGetImageBuffer(sample) else {
      setReady(true)
      return
    }
    let orientation =
      (CMGetAttachment(
        sample,
        key: RPVideoSampleOrientationKey as CFString,
        attachmentModeOut: nil
      ) as? NSNumber)?.uint32Value ?? CGImagePropertyOrientation.up.rawValue

    serialQueue.async { [weak self] in
      guard let self else { return }
      guard let data = self.serialize(imageBuffer: imageBuffer, orientation: orientation) else {
        self.setReady(true)
        return
      }
      self.pendingData = data
      self.byteIndex = 0
      self.flush()
    }
  }

  private func takeReady() -> Bool {
    readyLock.lock()
    defer { readyLock.unlock() }
    guard ready else { return false }
    ready = false
    return true
  }

  private func setReady(_ value: Bool) {
    readyLock.lock()
    ready = value
    readyLock.unlock()
  }

  private func flush() {
    guard let data = pendingData else {
      setReady(true)
      return
    }

    let remaining = data.count - byteIndex
    let length = min(remaining, Self.chunkSize)
    let written = data.withUnsafeBytes { buffer -> Int in
      guard let base = buffer.bindMemory(to: UInt8.self).baseAddress else { return 0 }
      return connection.write(base.advanced(by: byteIndex), maxLength: length)
    }
    if written > 0 { byteIndex += written }

    if byteIndex >= data.count {
      pendingData = nil
      byteIndex = 0
      setReady(true)
    }
  }

  private func serialize(imageBuffer: CVPixelBuffer, orientation: UInt32) -> Data? {
    let width = Int(CGFloat(CVPixelBufferGetWidth(imageBuffer)) / Self.scaleFactor)
    let height = Int(CGFloat(CVPixelBufferGetHeight(imageBuffer)) / Self.scaleFactor)
    let image = CIImage(cvPixelBuffer: imageBuffer).transformed(
      by: CGAffineTransform(scaleX: 1 / Self.scaleFactor, y: 1 / Self.scaleFactor)
    )

    guard
      let colorSpace = CGColorSpace(name: CGColorSpace.sRGB),
      let jpeg = Self.imageContext.jpegRepresentation(
        of: image,
        colorSpace: colorSpace,
        options: [
          CIImageRepresentationOption(
            rawValue: kCGImageDestinationLossyCompressionQuality as String
          ): Self.jpegQuality
        ]
      )
    else { return nil }

    let message = CFHTTPMessageCreateResponse(nil, 200, nil, kCFHTTPVersion1_1).takeRetainedValue()
    CFHTTPMessageSetHeaderFieldValue(message, "Content-Length" as CFString, String(jpeg.count) as CFString)
    CFHTTPMessageSetHeaderFieldValue(message, "Buffer-Width" as CFString, String(width) as CFString)
    CFHTTPMessageSetHeaderFieldValue(message, "Buffer-Height" as CFString, String(height) as CFString)
    CFHTTPMessageSetHeaderFieldValue(
      message,
      "Buffer-Orientation" as CFString,
      String(orientation) as CFString
    )
    CFHTTPMessageSetBody(message, jpeg as CFData)

    return CFHTTPMessageCopySerializedMessage(message).map { $0.takeRetainedValue() as Data }
  }
}
