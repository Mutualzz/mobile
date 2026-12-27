import AVFoundation
import ExpoModulesCore

private let headsetChangedEvent = "onHeadsetChanged"

private let headsetPortTypes: Set<AVAudioSession.Port> = [
  .headphones,
  .bluetoothA2DP,
  .bluetoothHFP,
  .bluetoothLE,
  .usbAudio,
  .carAudio,
  .airPlay,
]

private let bluetoothPortTypes: Set<AVAudioSession.Port> = [
  .bluetoothA2DP,
  .bluetoothHFP,
  .bluetoothLE,
]

public class AudioRouteModule: Module {
  private var active = false
  private var speakerOn = true
  private var lastHeadsetConnected = false
  private var headsetBypassed = false
  private var routeObserver: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("AudioRoute")

    Events(headsetChangedEvent)

    Function("isHeadsetConnected") { () -> Bool in
      self.isHeadsetConnected()
    }

    Function("isBluetoothConnected") { () -> Bool in
      AVAudioSession.sharedInstance().currentRoute.outputs.contains { output in
        bluetoothPortTypes.contains(output.portType)
      }
    }

    Function("setSpeakerOn") { (enabled: Bool) in
      self.speakerOn = enabled
      self.active = true
      self.applyRoute()
    }

    Function("setHeadsetBypassed") { (bypassed: Bool) in
      self.setHeadsetBypassed(bypassed)
    }

    Function("reset") {
      self.active = false
      self.headsetBypassed = false
      try? AVAudioSession.sharedInstance().overrideOutputAudioPort(.none)
    }

    OnCreate {
      self.lastHeadsetConnected = self.isHeadsetConnected()
      self.routeObserver = NotificationCenter.default.addObserver(
        forName: AVAudioSession.routeChangeNotification,
        object: nil,
        queue: .main
      ) { [weak self] notification in
        self?.handleRouteChange(notification)
      }
    }

    OnDestroy {
      if let routeObserver = self.routeObserver {
        NotificationCenter.default.removeObserver(routeObserver)
      }
      self.routeObserver = nil
    }
  }

  private func handleRouteChange(_ notification: Notification) {
    let reasonValue = notification.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt
    let reason = reasonValue.flatMap(AVAudioSession.RouteChangeReason.init(rawValue:))
    let deviceChanged = reason == .newDeviceAvailable || reason == .oldDeviceUnavailable
    let endsBypass = headsetBypassed && deviceChanged
    if endsBypass {
      setHeadsetBypassed(false)
    } else if active && reason != .override {
      applyRoute()
    }
    let connected = isHeadsetConnected()
    if connected == lastHeadsetConnected && !endsBypass { return }
    lastHeadsetConnected = connected
    sendEvent(headsetChangedEvent, ["connected": connected, "bypassed": headsetBypassed])
  }

  private func setHeadsetBypassed(_ bypassed: Bool) {
    if bypassed {
      guard isHeadsetConnected() else { return }
      headsetBypassed = true
      applyRoute()
      return
    }

    guard headsetBypassed else { return }
    headsetBypassed = false
    try? AVAudioSession.sharedInstance().overrideOutputAudioPort(.none)
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in
      guard let self, self.active else { return }
      self.applyRoute()
    }
  }

  private func isHeadsetConnected() -> Bool {
    AVAudioSession.sharedInstance().currentRoute.outputs.contains { output in
      headsetPortTypes.contains(output.portType)
    }
  }

  private func applyRoute() {
    let session = AVAudioSession.sharedInstance()
    let useSpeaker = headsetBypassed || (speakerOn && !isHeadsetConnected())
    try? session.overrideOutputAudioPort(useSpeaker ? .speaker : .none)
  }
}
