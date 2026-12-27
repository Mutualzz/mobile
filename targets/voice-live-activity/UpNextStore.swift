import Foundation

struct UpNextItem: Codable, Hashable {
  var kind: String
  var id: String
  var title: String
  var subtitle: String
  var startsAt: Date
  var endsAt: Date?
  var live: Bool
  var spaceId: String?
  var channelId: String?

  var isEvent: Bool { kind == "event" }

  var deepLink: URL? {
    if isEvent, let spaceId {
      return URL(string: "com.mutualzz.app:///widget?spaceId=\(spaceId)&eventId=\(id)")
    }
    if let channelId {
      return URL(string: "com.mutualzz.app:///widget?channelId=\(channelId)&messageId=\(id)")
    }
    return nil
  }

  func isOver(at date: Date) -> Bool {
    if isEvent {
      guard let endsAt else { return false }
      return endsAt <= date
    }
    return startsAt <= date
  }
}

enum UpNextStore {
  static let kind = "MutualzzUpNext"
  private static let cacheKey = "mutualzz.widget.upNext"

  private struct Response: Codable {
    var items: [UpNextItem]
  }

  static func load() async -> [UpNextItem]? {
    await WidgetApi.load("up-next", cacheKey: cacheKey, decode: decode)
  }

  static func cached() -> [UpNextItem]? {
    WidgetApi.cached(cacheKey, decode: decode)
  }

  private static func decode(_ data: Data) -> [UpNextItem]? {
    let formatter = ISO8601DateFormatter()
    formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]

    let decoder = JSONDecoder()
    decoder.dateDecodingStrategy = .custom { decoder in
      let container = try decoder.singleValueContainer()
      let value = try container.decode(String.self)
      guard let date = formatter.date(from: value) else {
        throw DecodingError.dataCorruptedError(
          in: container,
          debugDescription: "Invalid date"
        )
      }
      return date
    }
    return try? decoder.decode(Response.self, from: data).items
  }
}
