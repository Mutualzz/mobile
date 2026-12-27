import Foundation

struct PersonChat: Codable, Hashable {
  var id: String
  var name: String
  var avatarUrl: String?
  var unread: Bool
  var lastMessageId: String?
  var lastMessage: String?
}

private struct PeopleResponse: Codable {
  var items: [PersonChat]
}

enum PeopleStore {
  static func load(ids: [String]) async -> [PersonChat]? {
    await WidgetApi.fetch("chats?ids=\(ids.joined(separator: ","))") { data in
      try? JSONDecoder().decode(PeopleResponse.self, from: data).items
    }
  }
}
