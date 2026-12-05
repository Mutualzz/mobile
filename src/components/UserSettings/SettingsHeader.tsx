import { ScreenHeader } from "@components/Screen/Screen";
import { useCloseSettings } from "@hooks/useCloseSettings";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { ArrowLeftIcon, XIcon } from "phosphor-react-native";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { Pressable } from "react-native";

interface Props {
  title: string;
  section?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  headerRight?: ReactNode;
}

export const SettingsHeader = observer(
  ({
    title,
    section,
    subtitle,
    showBack = false,
    onBack,
    headerRight,
  }: Props) => {
    const { back, canGoBack } = useAppNavigation();
    const closeSettings = useCloseSettings();
    const { theme } = useTheme();

    const iconColor = theme.typography.colors.primary;

    const goBack = () => {
      if (onBack) {
        onBack();
        return;
      }
      if (canGoBack()) {
        back();
        return;
      }
      closeSettings();
    };

    return (
      <ScreenHeader
        safeTop={false}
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
          <Pressable hitSlop={8} onPress={goBack}>
            <ArrowLeftIcon size={22} weight="bold" color={iconColor} />
          </Pressable>
        )}
        <Box style={{ flex: 1, minWidth: 0 }}>
          <Typography level="body-lg" weight="bold" truncate="single">
            {section ? (
              <>
                <Typography level="body-lg" textColor="muted" weight={500}>
                  {`${title} / `}
                </Typography>
                {section}
              </>
            ) : (
              title
            )}
          </Typography>
          {subtitle ? (
            <Typography level="body-sm" textColor="muted" truncate="single">
              {subtitle}
            </Typography>
          ) : null}
        </Box>
        {headerRight}
        <Pressable hitSlop={8} onPress={closeSettings}>
          <XIcon size={22} weight="bold" color={iconColor} />
        </Pressable>
      </ScreenHeader>
    );
  },
);
