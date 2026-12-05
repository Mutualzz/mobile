import Foundation

final class BroadcastSocketConnection: NSObject {
  var onSpaceAvailable: (() -> Void)?
  var onClose: (() -> Void)?

  private let filePath: String
  private let socketHandle: Int32
  private var inputStream: InputStream?
  private var outputStream: OutputStream?
  private var networkThread: Thread?
  private var closed = false

  init?(filePath: String) {
    let handle = Darwin.socket(AF_UNIX, SOCK_STREAM, 0)
    guard handle != -1 else { return nil }
    self.filePath = filePath
    self.socketHandle = handle
    super.init()
  }

  func open() -> Bool {
    guard connectSocket() else {
      Darwin.close(socketHandle)
      return false
    }
    setupStreams()
    return true
  }

  func close() {
    guard !closed else { return }
    closed = true
    inputStream?.delegate = nil
    outputStream?.delegate = nil
    inputStream?.close()
    outputStream?.close()
    networkThread?.cancel()
    networkThread = nil
  }

  func write(_ bytes: UnsafePointer<UInt8>, maxLength length: Int) -> Int {
    guard let outputStream, outputStream.hasSpaceAvailable else { return 0 }
    return outputStream.write(bytes, maxLength: length)
  }

  private func connectSocket() -> Bool {
    var address = sockaddr_un()
    address.sun_family = sa_family_t(AF_UNIX)
    let pathBytes = filePath.utf8CString
    guard pathBytes.count <= MemoryLayout.size(ofValue: address.sun_path) else {
      return false
    }

    withUnsafeMutablePointer(to: &address.sun_path) { pathPointer in
      pathPointer.withMemoryRebound(to: CChar.self, capacity: pathBytes.count) { destination in
        pathBytes.withUnsafeBufferPointer { source in
          guard let sourceAddress = source.baseAddress else { return }
          destination.update(from: sourceAddress, count: source.count)
        }
      }
    }

    let status = withUnsafePointer(to: &address) { addressPointer in
      addressPointer.withMemoryRebound(to: sockaddr.self, capacity: 1) { socketAddress in
        Darwin.connect(socketHandle, socketAddress, socklen_t(MemoryLayout<sockaddr_un>.size))
      }
    }
    return status == 0
  }

  private func setupStreams() {
    var readStream: Unmanaged<CFReadStream>?
    var writeStream: Unmanaged<CFWriteStream>?
    CFStreamCreatePairWithSocket(kCFAllocatorDefault, socketHandle, &readStream, &writeStream)

    let input: InputStream? = readStream.map { $0.takeRetainedValue() as InputStream }
    let output: OutputStream? = writeStream.map { $0.takeRetainedValue() as OutputStream }
    let closeSocketKey = Stream.PropertyKey(kCFStreamPropertyShouldCloseNativeSocket as String)
    _ = input?.setProperty(kCFBooleanTrue, forKey: closeSocketKey)
    _ = output?.setProperty(kCFBooleanTrue, forKey: closeSocketKey)
    input?.delegate = self
    output?.delegate = self
    inputStream = input
    outputStream = output

    let thread = Thread { [weak self] in
      guard let self else { return }
      self.inputStream?.schedule(in: .current, forMode: .default)
      self.outputStream?.schedule(in: .current, forMode: .default)
      self.inputStream?.open()
      self.outputStream?.open()
      while !Thread.current.isCancelled {
        RunLoop.current.run(until: Date(timeIntervalSinceNow: 0.25))
      }
    }
    thread.name = "com.mutualzz.app.broadcast.network"
    networkThread = thread
    thread.start()
  }

  private func handleClosed() {
    guard !closed else { return }
    close()
    onClose?()
  }
}

extension BroadcastSocketConnection: StreamDelegate {
  func stream(_ stream: Stream, handle eventCode: Stream.Event) {
    switch eventCode {
    case .hasSpaceAvailable:
      onSpaceAvailable?()
    case .endEncountered, .errorOccurred:
      handleClosed()
    default:
      break
    }
  }
}
