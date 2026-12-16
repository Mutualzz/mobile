package expo.modules.audioroute

import android.content.Context
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val HEADSET_CHANGED_EVENT = "onHeadsetChanged"

private val HEADSET_TYPES = buildSet {
  add(AudioDeviceInfo.TYPE_WIRED_HEADSET)
  add(AudioDeviceInfo.TYPE_WIRED_HEADPHONES)
  add(AudioDeviceInfo.TYPE_BLUETOOTH_SCO)
  add(AudioDeviceInfo.TYPE_BLUETOOTH_A2DP)
  add(AudioDeviceInfo.TYPE_USB_HEADSET)
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
    add(AudioDeviceInfo.TYPE_BLE_HEADSET)
    add(AudioDeviceInfo.TYPE_BLE_SPEAKER)
  }
}

class AudioRouteModule : Module() {
  private var active = false
  private var speakerOn = true
  private var lastHeadsetConnected = false
  private var callbackRegistered = false

  private val audioManager: AudioManager?
    get() = appContext.reactContext?.getSystemService(Context.AUDIO_SERVICE) as? AudioManager

  private val deviceCallback = object : AudioDeviceCallback() {
    override fun onAudioDevicesAdded(addedDevices: Array<out AudioDeviceInfo>) = onDevicesChanged()
    override fun onAudioDevicesRemoved(removedDevices: Array<out AudioDeviceInfo>) = onDevicesChanged()
  }

  override fun definition() = ModuleDefinition {
    Name("AudioRoute")

    Events(HEADSET_CHANGED_EVENT)

    Function("isHeadsetConnected") {
      isHeadsetConnected()
    }

    Function("setSpeakerOn") { enabled: Boolean ->
      speakerOn = enabled
      active = true
      registerCallback()
      applyRoute()
    }

    Function("reset") {
      active = false
      val manager = audioManager ?: return@Function Unit
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        manager.clearCommunicationDevice()
      } else {
        @Suppress("DEPRECATION")
        manager.isSpeakerphoneOn = false
      }
      manager.mode = AudioManager.MODE_NORMAL
    }

    OnCreate {
      lastHeadsetConnected = isHeadsetConnected()
      registerCallback()
    }

    OnDestroy {
      if (callbackRegistered) audioManager?.unregisterAudioDeviceCallback(deviceCallback)
      callbackRegistered = false
    }
  }

  private fun registerCallback() {
    if (callbackRegistered) return
    val manager = audioManager ?: return
    manager.registerAudioDeviceCallback(deviceCallback, Handler(Looper.getMainLooper()))
    callbackRegistered = true
  }

  private fun onDevicesChanged() {
    val connected = isHeadsetConnected()
    if (active) applyRoute()
    if (connected == lastHeadsetConnected) return
    lastHeadsetConnected = connected
    sendEvent(HEADSET_CHANGED_EVENT, mapOf("connected" to connected))
  }

  private fun isHeadsetConnected(): Boolean {
    val manager = audioManager ?: return false
    return manager.getDevices(AudioManager.GET_DEVICES_OUTPUTS).any { it.type in HEADSET_TYPES }
  }

  private fun applyRoute() {
    val manager = audioManager ?: return
    manager.mode = AudioManager.MODE_IN_COMMUNICATION

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val devices = manager.availableCommunicationDevices
      val headset = devices.firstOrNull { it.type in HEADSET_TYPES }
      val target = headset
        ?: devices.firstOrNull {
          it.type == if (speakerOn) AudioDeviceInfo.TYPE_BUILTIN_SPEAKER else AudioDeviceInfo.TYPE_BUILTIN_EARPIECE
        }
      if (target != null) manager.setCommunicationDevice(target) else manager.clearCommunicationDevice()
      return
    }

    @Suppress("DEPRECATION")
    manager.isSpeakerphoneOn = speakerOn && !isHeadsetConnected()
  }
}
