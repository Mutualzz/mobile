import { Typography, useTheme } from "@mutualzz/ui-native";
import { useScaledWidgetPaletteItemWidth } from "@utils/accessibilityLayout";
import type { MobileWidgetType } from "./profileWidgetEditor.utils";
import {
  HeadphonesIcon,
  ImageIcon,
  ImagesIcon,
  PlayCircleIcon,
  LinkIcon,
  LinkSimpleIcon,
  MinusIcon,
  MusicNotesIcon,
  PencilSimpleIcon,
  PulseIcon,
  QuotesIcon,
  ShieldCheckIcon,
  StickerIcon,
  TextAaIcon,
  TimerIcon,
  UsersThreeIcon,
} from "phosphor-react-native";
import { Pressable, ScrollView } from "react-native";
import { useTranslation } from "react-i18next";

const ITEMS: {
  type: MobileWidgetType;
  Icon: typeof TextAaIcon;
}[] = [
  { type: "text", Icon: TextAaIcon },
  { type: "quote", Icon: QuotesIcon },
  { type: "image", Icon: ImageIcon },
  { type: "gallery", Icon: ImagesIcon },
  { type: "sticker", Icon: StickerIcon },
  { type: "music", Icon: MusicNotesIcon },
  { type: "nowPlaying", Icon: HeadphonesIcon },
  { type: "embed", Icon: PlayCircleIcon },
  { type: "links", Icon: LinkIcon },
  { type: "connections", Icon: LinkSimpleIcon },
  { type: "activity", Icon: PulseIcon },
  { type: "roles", Icon: ShieldCheckIcon },
  { type: "mutual", Icon: UsersThreeIcon },
  { type: "countdown", Icon: TimerIcon },
  { type: "divider", Icon: MinusIcon },
  { type: "draw", Icon: PencilSimpleIcon },
];

interface Props {
  onAddWidget: (type: MobileWidgetType) => void;
}

export function ProfileWidgetPalette({ onAddWidget }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation("settings");
  const itemWidth = useScaledWidgetPaletteItemWidth();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{
        gap: 8,
        paddingHorizontal: 12,
        alignItems: "flex-start",
      }}
    >
      {ITEMS.map(({ type, Icon }) => (
        <Pressable
          key={type}
          onPress={() => onAddWidget(type)}
          style={{
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            width: itemWidth,
            paddingVertical: 8,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: `${theme.typography.colors.muted}48`,
          }}
        >
          <Icon size={20} color={theme.typography.colors.primary} />
          <Typography level="body-xs" truncate="single">
            {t(`profile.blocks.${type}`)}
          </Typography>
        </Pressable>
      ))}
    </ScrollView>
  );
}
