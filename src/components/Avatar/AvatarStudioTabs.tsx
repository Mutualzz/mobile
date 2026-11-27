import { Button } from "@components/Button";
import { useSettingsIconColor } from "@components/UserSettings/settingsTheme";
import { ButtonGroup } from "@mutualzz/ui-native";
import {
  ClockCounterClockwiseIcon,
  ImagesIcon,
  PaintBrushIcon,
  UploadSimpleIcon,
} from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

export const AVATAR_STUDIO_TABS = [
  {
    method: "upload",
    labelKey: "profile.methodUpload",
    icon: UploadSimpleIcon,
  },
  { method: "draw", labelKey: "profile.methodDraw", icon: PaintBrushIcon },
  { method: "avatars", labelKey: "profile.methodAvatars", icon: ImagesIcon },
  {
    method: "previous",
    labelKey: "profile.methodPrevious",
    icon: ClockCounterClockwiseIcon,
  },
] as const;

export type AvatarStudioTab = (typeof AVATAR_STUDIO_TABS)[number]["method"];

export const isAvatarStudioTab = (value: unknown): value is AvatarStudioTab =>
  AVATAR_STUDIO_TABS.some((tab) => tab.method === value);

interface Props {
  tab: AvatarStudioTab;
  onTabChange: (tab: AvatarStudioTab) => void;
  disabled?: boolean;
}

export function AvatarStudioTabs({ tab, onTabChange, disabled }: Props) {
  const { t } = useTranslation("settings");
  const iconColor = useSettingsIconColor();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
    >
      <ButtonGroup orientation="horizontal" spacing={6}>
        {AVATAR_STUDIO_TABS.map((item) => {
          const Icon = item.icon;
          const active = item.method === tab;

          return (
            <Button
              key={item.method}
              size="sm"
              variant={active ? "soft" : "plain"}
              disabled={disabled}
              onPress={() => onTabChange(item.method)}
              startDecorator={
                <Icon
                  size={16}
                  weight={active ? "fill" : "regular"}
                  color={iconColor}
                />
              }
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              {t(item.labelKey)}
            </Button>
          );
        })}
      </ButtonGroup>
    </ScrollView>
  );
}
