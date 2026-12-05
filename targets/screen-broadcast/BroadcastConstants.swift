import Foundation

enum BroadcastConstants {
  static let appGroupId = "group.com.mutualzz.app"
  static let socketFileName = "rtc_SSFD"
  static let startedNotification = "com.mutualzz.app.screenBroadcastStarted" as CFString
  static let stoppedNotification = "com.mutualzz.app.screenBroadcastStopped" as CFString
  static let stopRequestNotification = "com.mutualzz.app.screenBroadcastStopRequest" as CFString

  static var socketFilePath: String? {
    FileManager.default
      .containerURL(forSecurityApplicationGroupIdentifier: appGroupId)?
      .appendingPathComponent(socketFileName)
      .path
  }

  static func post(_ name: CFString) {
    CFNotificationCenterPostNotification(
      CFNotificationCenterGetDarwinNotifyCenter(),
      CFNotificationName(name),
      nil,
      nil,
      true
    )
  }
}
