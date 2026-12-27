import Foundation

struct InboxItem: Codable, Hashable {
  var kind: String
  var channelId: String
  var messageId: String
  var authorName: String
  var place: String?
  var body: String
  var avatarUrl: String?

  var isMention: Bool { kind == "mention" }

  var deepLink: URL? {
    isMention
      ? URL(string: "com.mutualzz.app:///widget?channelId=\(channelId)&messageId=\(messageId)")
      : URL(string: "com.mutualzz.app:///widget?channelId=\(channelId)")
  }
}

struct Inbox: Codable, Hashable {
  var unreadCount: Int
  var items: [InboxItem]
}

enum InboxStore {
  static let kind = "MutualzzUnread"
  private static let cacheKey = "mutualzz.widget.inbox"

  static func load() async -> Inbox? {
    await WidgetApi.load("inbox", cacheKey: cacheKey, decode: decode)
  }

  static func cached() -> Inbox? {
    WidgetApi.cached(cacheKey, decode: decode)
  }

  static func markRead(channelId: String, messageId: String) async {
    let marked = await WidgetApi.post(
      "ack",
      body: ["channelId": channelId, "messageId": messageId]
    )
    guard marked, var inbox = cached() else { return }

    let remaining = inbox.items.filter { $0.channelId != channelId }
    guard remaining.count < inbox.items.count else { return }
    inbox.items = remaining
    inbox.unreadCount = max(inbox.unreadCount - 1, 0)
    if let data = try? JSONEncoder().encode(inbox) {
      WidgetSnapshotStore.defaults?.set(data, forKey: cacheKey)
    }
  }

  private static func decode(_ data: Data) -> Inbox? {
    try? JSONDecoder().decode(Inbox.self, from: data)
  }
}
