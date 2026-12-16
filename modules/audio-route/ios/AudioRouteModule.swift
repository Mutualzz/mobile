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

public class AudioRouteModule: Module {
  private var active = false
  private var speakerOn = true
  private var lastHeadsetConnected = false
  private var routeObserver: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("AudioRoute")

    Events(headsetChangedEvent)

    Function("isHeadsetConnected") { () -> Bool in
      self.isHeadsetConnected()
    }

    Function("setSpeakerOn") { (enabled: Bool) in
      self.speakerOn = enabled
      self.active = true
      self.applyRoute()
    }

    Function("reset") {
      self.active = false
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
    if active && reason != .override {
      applyRoute()
    }
    let connected = isHeadsetConnected()
    if connected == lastHeadsetConnected { return }
    lastHeadsetConnected = connected
    sendEvent(headsetChangedEvent, ["connected": connected])
  }

  private func isHeadsetConnected() -> Bool {
    AVAudioSession.sharedInstance().currentRoute.outputs.contains { output in
      headsetPortTypes.contains(output.portType)
    }
  }

  private func applyRoute() {
    let session = AVAudioSession.sharedInstance()
    let useSpeaker = speakerOn && !isHeadsetConnected()
    try? session.overrideOutputAudioPort(useSpeaker ? .speaker : .none)
  }
}
