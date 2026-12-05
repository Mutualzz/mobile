import Foundation
import ReplayKit

final class SampleHandler: RPBroadcastSampleHandler {
  private static let connectRetryInterval: TimeInterval = 0.5
  private static let maxConnectAttempts = 30
  private static let frameStride = 2

  private var connection: BroadcastSocketConnection?
  private var uploader: BroadcastSampleUploader?
  private var frameCount = 0
  private var observingStopRequest = false

  override func broadcastStarted(withSetupInfo setupInfo: [String: NSObject]?) {
    BroadcastConstants.post(BroadcastConstants.startedNotification)
    observeStopRequest()
    connect(attempt: 1)
  }

  override func broadcastFinished() {
    stopObservingStopRequest()
    connection?.close()
    connection = nil
    uploader = nil
    BroadcastConstants.post(BroadcastConstants.stoppedNotification)
  }

  override func processSampleBuffer(_ sampleBuffer: CMSampleBuffer, with sampleBufferType: RPSampleBufferType) {
    guard sampleBufferType == .video else { return }
    frameCount += 1
    guard frameCount % Self.frameStride == 0 else { return }
    uploader?.send(sample: sampleBuffer)
  }

  private func connect(attempt: Int) {
    guard
      let path = BroadcastConstants.socketFilePath,
      let candidate = BroadcastSocketConnection(filePath: path)
    else {
      finish()
      return
    }

    if candidate.open() {
      candidate.onClose = { [weak self] in
        DispatchQueue.main.async { self?.finish() }
      }
      connection = candidate
      uploader = BroadcastSampleUploader(connection: candidate)
      return
    }

    guard attempt < Self.maxConnectAttempts else {
      finish()
      return
    }
    DispatchQueue.main.asyncAfter(deadline: .now() + Self.connectRetryInterval) { [weak self] in
      self?.connect(attempt: attempt + 1)
    }
  }

  private func finish() {
    let error = NSError(
      domain: RPRecordingErrorDomain,
      code: RPRecordingErrorCode.userDeclined.rawValue,
      userInfo: [NSLocalizedDescriptionKey: "Screen sharing stopped"]
    )
    finishBroadcastWithError(error)
  }

  private func observeStopRequest() {
    guard !observingStopRequest else { return }
    observingStopRequest = true
    let observer = UnsafeRawPointer(Unmanaged.passUnretained(self).toOpaque())
    CFNotificationCenterAddObserver(
      CFNotificationCenterGetDarwinNotifyCenter(),
      observer,
      { _, observer, _, _, _ in
        guard let observer else { return }
        let handler = Unmanaged<SampleHandler>.fromOpaque(observer).takeUnretainedValue()
        DispatchQueue.main.async { handler.finish() }
      },
      BroadcastConstants.stopRequestNotification,
      nil,
      .deliverImmediately
    )
  }

  private func stopObservingStopRequest() {
    guard observingStopRequest else { return }
    observingStopRequest = false
    let observer = UnsafeRawPointer(Unmanaged.passUnretained(self).toOpaque())
    CFNotificationCenterRemoveObserver(
      CFNotificationCenterGetDarwinNotifyCenter(),
      observer,
      CFNotificationName(BroadcastConstants.stopRequestNotification),
      nil
    )
  }
}
