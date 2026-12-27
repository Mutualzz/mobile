import WidgetKit
import SwiftUI

@main
struct MutualzzWidgetsBundle: WidgetBundle {
  var body: some Widget {
    VoiceChannelLiveActivityWidget()
    MutualzzInboxWidget()
    MutualzzSpaceWidget()
    MutualzzPeopleWidget()
    MutualzzUpNextWidget()
    if #available(iOS 18.0, *) {
      VoiceMuteControlWidget()
      VoiceDeafenControlWidget()
    }
  }
}
