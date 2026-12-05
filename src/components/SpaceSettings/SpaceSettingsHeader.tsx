import { ScreenHeader } from "@components/Screen/Screen";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { ArrowLeftIcon, XIcon } from "phosphor-react-native";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { Pressable } from "react-native";
import { useTranslation } from "react-i18next";

interface Props {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onClose?: () => void;
  headerRight?: ReactNode;
}

export const SpaceSettingsHeader = observer(
  ({ title, subtitle, showBack = false, onClose, headerRight }: Props) => {
    const { t: tSettings } = useTranslation("settings");
    const { back } = useAppNavigation();
    const { theme } = useTheme();
    const iconColor = theme.typography.colors.primary;

    return (
      <ScreenHeader
        safeHorizontal={false}
        style={{
          paddingHorizontal: 12,
          gap: 10,
          borderTopWidth: 0,
          borderBottomWidth: 0,
          borderLeftWidth: 0,
          borderRightWidth: 0,
        }}
      >
        {showBack && (
          <Pressable
            hitSlop={11}
            onPress={() => back()}
            accessibilityRole="button"
            accessibilityLabel={tSettings("profile.inspector.back")}
          >
            <ArrowLeftIcon size={22} weight="bold" color={iconColor} />
          </Pressable>
        )}
        <Box style={{ flex: 1, minWidth: 0 }}>
          <Typography level="body-lg" weight="bold" truncate="single">
            {title}
          </Typography>
          {subtitle ? (
            <Typography level="body-xs" textColor="muted" truncate="single">
              {subtitle}
            </Typography>
          ) : null}
        </Box>
        {headerRight}
        {onClose && (
          <Pressable
            hitSlop={11}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={tSettings("profile.close")}
          >
            <XIcon size={22} weight="bold" color={iconColor} />
          </Pressable>
        )}
      </ScreenHeader>
    );
  },
);
