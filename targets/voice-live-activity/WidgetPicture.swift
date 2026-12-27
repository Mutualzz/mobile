import SwiftUI
import WidgetKit

struct WidgetPicture: View {
  @Environment(\.widgetRenderingMode) private var renderingMode

  let image: UIImage?
  let name: String
  let size: CGFloat
  let fallbackColor: Color

  var body: some View {
    Group {
      if let image {
        Image(uiImage: image)
          .resizable()
          .keepsFullColor()
          .aspectRatio(contentMode: .fill)
      } else {
        ZStack {
          fallbackColor.opacity(renderingMode == .fullColor ? 1 : 0.3)
          Text(String(name.prefix(1)).uppercased())
            .font(.system(size: size * 0.42, weight: .bold))
            .foregroundStyle(.white)
        }
      }
    }
    .frame(width: size, height: size)
  }
}

extension Image {
  @ViewBuilder
  func keepsFullColor() -> some View {
    if #available(iOS 18.0, *) {
      widgetAccentedRenderingMode(.fullColor)
    } else {
      self
    }
  }
}
