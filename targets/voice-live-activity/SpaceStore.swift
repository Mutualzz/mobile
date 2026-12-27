import Foundation

struct SpaceSummary: Codable, Hashable {
  var id: String
  var name: String
  var iconUrl: String?
  var bannerUrl: String?
  var bannerColor: String?
  var unreadCount: Int
  var mentionCount: Int
  var voiceMemberCount: Int
  var voiceChannels: [VoiceChannel]
  var checkedAt: Double

  struct VoiceChannel: Codable, Hashable {
    var id: String
    var name: String
    var iconEmoji: String?
    var iconUrl: String?
    var iconRounded: Bool?
    var memberCount: Int
    var members: [VoiceMember]
  }

  struct VoiceMember: Codable, Hashable {
    var name: String
    var avatarUrl: String?
  }

  var deepLink: URL? {
    URL(string: "com.mutualzz.app:///widget?spaceId=\(id)")
  }

  var voiceExpiresAt: Date {
    Date(timeIntervalSince1970: checkedAt / 1000).addingTimeInterval(60 * 60)
  }
}

enum SpaceStore {
  static let kind = "MutualzzPinnedSpace"
  private static let cacheKeyPrefix = "mutualzz.widget.space."

  static func load(spaceId: String) async -> SpaceSummary? {
    await WidgetApi.load(
      "spaces/\(spaceId)",
      cacheKey: cacheKeyPrefix + spaceId,
      decode: decode
    )
  }

  static func cached(spaceId: String) -> SpaceSummary? {
    WidgetApi.cached(cacheKeyPrefix + spaceId, decode: decode)
  }

  private static func decode(_ data: Data) -> SpaceSummary? {
    try? JSONDecoder().decode(SpaceSummary.self, from: data)
  }
}
