import Foundation
import WidgetKit

enum WidgetSnapshotStore {
  static let appGroupId = "group.com.mutualzz.app"
  static let snapshotKey = "mutualzz.widget.snapshot"
  static let pendingWidgetActionKey = "mutualzz.widget.pendingAction"
  static let darwinWidgetAction = "com.mutualzz.app.widgetAction" as CFString

  static let pinnedDmKind = "MutualzzPinnedDm"

  static var defaults: UserDefaults? {
    UserDefaults(suiteName: appGroupId)
  }

  static func load() -> WidgetSnapshot? {
    guard let raw = defaults?.string(forKey: snapshotKey),
          let data = raw.data(using: .utf8)
    else { return nil }
    return try? JSONDecoder().decode(WidgetSnapshot.self, from: data)
  }

  static func postWidgetAction(_ action: String) {
    defaults?.set(action, forKey: pendingWidgetActionKey)
    defaults?.synchronize()
    CFNotificationCenterPostNotification(
      CFNotificationCenterGetDarwinNotifyCenter(),
      CFNotificationName(darwinWidgetAction),
      nil,
      nil,
      true
    )
  }
}

struct WidgetSnapshot: Codable, Hashable {
  var spaces: [SpaceSnapshot]
  var dms: [DmSnapshot]
  var theme: ThemeSnapshot

  struct SpaceSnapshot: Codable, Hashable {
    var id: String
    var name: String
  }

  struct DmSnapshot: Codable, Hashable {
    var id: String
    var name: String
    var unread: Bool
    var mentionCount: Int
    var deepLink: String
    var isGroup: Bool?
    var avatarFile: String?
    var lastMessageId: String?
    var lastMessage: String?
  }

  struct ThemeSnapshot: Codable, Hashable {
    var accentColor: String
    var textColor: String
    var mutedTextColor: String
    var dangerColor: String
    var backgroundColor: String
  }

  static let empty = WidgetSnapshot(
    spaces: [],
    dms: [],
    theme: ThemeSnapshot(
      accentColor: "#00D1C1",
      textColor: "#FFFFFF",
      mutedTextColor: "#B0A8B8",
      dangerColor: "#E1556B",
      backgroundColor: "#241927"
    )
  )
}
