import { ProfileMarkdownContent } from "@components/Profile/shared/ProfileMarkdownContent";
import {
  resolveWidgetPadding,
  useWidgetTextAppearance,
  WidgetTextEffect,
} from "@components/Profile/widgets/widgetAppearance";
import type { MobileProfileTextBlock, ProfileBlockSize } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

const LINE_CLAMP: Record<ProfileBlockSize, number> = { s: 2, m: 4, l: 8 };

interface Props {
  block: MobileProfileTextBlock;
  size: ProfileBlockSize;
  ownerId?: string | null;
}

export function ProfileTextWidgetView({ block, size, ownerId }: Props) {
  const { t } = useTranslation("settings");
  const { textStyle, fill, fontPending } = useWidgetTextAppearance(
    block,
    ownerId,
  );

  return (
    <View
      style={{
        width: "100%",
        height: "100%",
        padding: resolveWidgetPadding(block, 12),
        opacity: fontPending ? 0 : 1,
      }}
    >
      {block.content ? (
        <WidgetTextEffect fill={fill}>
          <ProfileMarkdownContent
            value={block.content}
            lineClamp={LINE_CLAMP[size]}
            textStyle={textStyle}
          />
        </WidgetTextEffect>
      ) : (
        <Typography level="body-md" textColor="muted">
          {t("profile.blocks.text")}
        </Typography>
      )}
    </View>
  );
}

export function ProfileTextWidgetExpandedContent({
  block,
  ownerId,
}: {
  block: MobileProfileTextBlock;
  ownerId?: string | null;
}) {
  const { t } = useTranslation("settings");
  const { textStyle, fill, fontPending } = useWidgetTextAppearance(
    block,
    ownerId,
  );

  return block.content ? (
    <View style={{ opacity: fontPending ? 0 : 1 }}>
      <WidgetTextEffect fill={fill}>
        <ProfileMarkdownContent value={block.content} textStyle={textStyle} />
      </WidgetTextEffect>
    </View>
  ) : (
    <Typography level="body-md" textColor="muted">
      {t("profile.blocks.text")}
    </Typography>
  );
}
