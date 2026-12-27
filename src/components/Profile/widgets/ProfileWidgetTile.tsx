import { ProfileBackgroundLayer } from "@components/Profile/shared/ProfileBackgroundLayer";
import type { UserProfile } from "@stores/objects/UserProfile";
import {
  resolveProfileBackgroundFill,
  resolveProfileBlockCornerRadius,
} from "@mutualzz/ui-core";
import type {
  ProfileBlockAppearance,
  ProfileBlockEntrance,
  ProfileBlockType,
} from "@mutualzz/types";
import { useWidgetEntranceStyle } from "./widgetAppearance";
import {
  getWidgetChromeStyle,
  WidgetGlass,
} from "@components/Profile/widgets/widgetAppearance";
import { Paper, useTheme } from "@mutualzz/ui-native";
import { useScaledSquareSize } from "@utils/accessibilityLayout";
import { ArrowsOutSimpleIcon } from "phosphor-react-native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

interface Props {
  type: ProfileBlockType;
  typeLabel: string;
  height: number;
  cornerRadius?: number;
  backgroundColor?: string | null;
  profile?: UserProfile;
  onMaximize?: () => void;
  interactive?: boolean;
  appearance?: ProfileBlockAppearance | null;
  dimmed?: boolean;
  entrance?: ProfileBlockEntrance;
  children: ReactNode;
}

export function ProfileWidgetTile({
  type,
  typeLabel,
  height,
  cornerRadius,
  backgroundColor,
  profile,
  onMaximize,
  interactive = true,
  appearance,
  dimmed = false,
  entrance,
  children,
}: Props) {
  const { t } = useTranslation("common");
  const { theme } = useTheme();
  const expandChipSize = useScaledSquareSize(24);
  const resolvedCornerRadius =
    cornerRadius ??
    resolveProfileBlockCornerRadius(
      { type, cornerRadius: undefined },
      "mobile",
    );
  const customBackground = backgroundColor?.trim() || null;
  const solidFill =
    customBackground &&
    !customBackground.toLowerCase().startsWith("linear-gradient")
      ? resolveProfileBackgroundFill(customBackground, theme.colors.surface)
      : null;

  const entranceStyle = useWidgetEntranceStyle(entrance);
  const chrome = getWidgetChromeStyle(appearance, String(theme.colors.neutral));
  const frameOpacity = chrome.opacity * (dimmed ? 0.35 : 1);

  const content = (
    <>
      {chrome.glassBlur > 0 ? <WidgetGlass blur={chrome.glassBlur} /> : null}
      {customBackground && profile ? (
        <ProfileBackgroundLayer
          profile={profile}
          backgroundColor={customBackground}
          backgroundImage={null}
        />
      ) : null}
      {interactive ? (
        children
      ) : (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {children}
        </View>
      )}
      {onMaximize ? (
        <View
          pointerEvents="none"
          style={[
            styles.expandChip,
            {
              width: expandChipSize,
              height: expandChipSize,
              borderRadius: expandChipSize / 2,
            },
          ]}
        >
          <ArrowsOutSimpleIcon size={12} color="#fff" weight="bold" />
        </View>
      ) : null}
    </>
  );

  return (
    <Animated.View
      style={[
        entranceStyle,
        {
          width: "100%",
          height,
          borderRadius: resolvedCornerRadius,
          ...(chrome.boxShadow ? { boxShadow: chrome.boxShadow } : {}),
        },
      ]}
    >
      <Paper
        elevation={chrome.boxShadow ? 0 : 1}
        style={{
          width: "100%",
          height,
          borderRadius: resolvedCornerRadius,
          overflow: "hidden",
          ...(chrome.glassBlur > 0 ? { backgroundColor: "transparent" } : {}),
          ...(solidFill ? { backgroundColor: solidFill } : {}),
          ...(appearance?.hideOutline
            ? { borderWidth: 0, elevation: 0, shadowOpacity: 0 }
            : {}),
          ...chrome.frame,
          opacity: frameOpacity < 1 ? frameOpacity : undefined,
        }}
      >
        {onMaximize ? (
          <Pressable
            onPress={onMaximize}
            accessibilityRole="button"
            accessibilityLabel={t("a11y.expandWidget", { type: typeLabel })}
            accessibilityHint={t("a11y.expandWidgetHint")}
            style={StyleSheet.absoluteFill}
          >
            {content}
          </Pressable>
        ) : (
          content
        )}
      </Paper>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  expandChip: {
    position: "absolute",
    right: 6,
    bottom: 6,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.45)",
  },
});
