import Foundation

enum WidgetApi {
  private static let credentialsKey = "mutualzz.widget.credentials"

  private struct Credentials: Codable {
    var token: String
    var widgetsUrl: String
  }

  static func load<Value>(
    _ path: String,
    cacheKey: String,
    decode: (Data) -> Value?
  ) async -> Value? {
    guard let credentials = loadCredentials(),
          let request = makeRequest(path, credentials: credentials)
    else { return nil }

    guard let (data, response) = try? await URLSession.shared.data(for: request),
          let httpResponse = response as? HTTPURLResponse
    else { return cached(cacheKey, decode: decode) }

    if httpResponse.statusCode == 401 || httpResponse.statusCode == 404 {
      WidgetSnapshotStore.defaults?.removeObject(forKey: cacheKey)
      return nil
    }
    guard httpResponse.statusCode == 200, let value = decode(data) else {
      return cached(cacheKey, decode: decode)
    }

    if loadCredentials()?.token == credentials.token {
      WidgetSnapshotStore.defaults?.set(data, forKey: cacheKey)
    }
    return value
  }

  static func fetch<Value>(_ path: String, decode: (Data) -> Value?) async -> Value? {
    guard let credentials = loadCredentials(),
          let request = makeRequest(path, credentials: credentials),
          let (data, response) = try? await URLSession.shared.data(for: request),
          (response as? HTTPURLResponse)?.statusCode == 200
    else { return nil }
    return decode(data)
  }

  static func cached<Value>(_ cacheKey: String, decode: (Data) -> Value?) -> Value? {
    guard let data = WidgetSnapshotStore.defaults?.data(forKey: cacheKey) else { return nil }
    return decode(data)
  }

  static func post(_ path: String, body: [String: String]) async -> Bool {
    guard let credentials = loadCredentials(),
          var request = makeRequest(path, credentials: credentials),
          let data = try? JSONEncoder().encode(body)
    else { return false }

    request.httpMethod = "POST"
    request.httpBody = data
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")

    guard let (_, response) = try? await URLSession.shared.data(for: request),
          let httpResponse = response as? HTTPURLResponse
    else { return false }
    return (200..<300).contains(httpResponse.statusCode)
  }

  static func loadImages(_ addresses: [String]) async -> [String: Data] {
    await withTaskGroup(of: (String, Data?).self) { group in
      for address in Set(addresses) {
        group.addTask { (address, await loadImage(address)) }
      }

      var images: [String: Data] = [:]
      for await (address, data) in group {
        images[address] = data
      }
      return images
    }
  }

  private static func loadImage(_ address: String) async -> Data? {
    guard let url = URL(string: address) else { return nil }
    let request = URLRequest(
      url: url,
      cachePolicy: .returnCacheDataElseLoad,
      timeoutInterval: 5
    )
    guard let (data, response) = try? await URLSession.shared.data(for: request),
          (response as? HTTPURLResponse)?.statusCode == 200
    else { return nil }
    return data
  }

  private static func makeRequest(_ path: String, credentials: Credentials) -> URLRequest? {
    guard let url = URL(string: "\(credentials.widgetsUrl)/\(path)") else { return nil }
    var request = URLRequest(url: url)
    request.timeoutInterval = 10
    request.cachePolicy = .reloadIgnoringLocalCacheData
    request.setValue(credentials.token, forHTTPHeaderField: "X-Widget-Token")
    return request
  }

  private static func loadCredentials() -> Credentials? {
    guard let raw = WidgetSnapshotStore.defaults?.string(forKey: credentialsKey) else {
      return nil
    }
    return try? JSONDecoder().decode(Credentials.self, from: Data(raw.utf8))
  }
}
