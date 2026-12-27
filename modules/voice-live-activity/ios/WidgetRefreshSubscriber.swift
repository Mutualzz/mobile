import ExpoModulesCore
import UIKit
import WidgetKit

public class WidgetRefreshSubscriber: ExpoAppDelegateSubscriber {
  private static let kindsByScope = [
    "messages": ["MutualzzPinnedDm", "MutualzzUnread"],
    "space": ["MutualzzPinnedSpace"],
  ]

  public func application(
    _ application: UIApplication,
    didReceiveRemoteNotification userInfo: [AnyHashable: Any],
    fetchCompletionHandler completionHandler: @escaping (UIBackgroundFetchResult) -> Void
  ) {
    let payload = userInfo["body"] as? [String: Any] ?? [:]
    guard payload["pushType"] as? String == "widget",
          let scope = payload["widgets"] as? String,
          let kinds = Self.kindsByScope[scope]
    else {
      completionHandler(.noData)
      return
    }

    for kind in kinds {
      WidgetCenter.shared.reloadTimelines(ofKind: kind)
    }
    completionHandler(.newData)
  }
}
