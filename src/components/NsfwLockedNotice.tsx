import { Button } from "@components/Button";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Href } from "expo-router";
import { LockSimpleIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

interface Props {
  kind: "space" | "channel";
  compact?: boolean;
}

export const NsfwLockedNotice = ({ kind, compact }: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const { navigate } = useAppNavigation();

  return (
    <Box
      flex={1}
      alignItems="center"
      justifyContent="center"
      gap={2}
      p={compact ? 3 : 5}
    >
      <LockSimpleIcon
        size={compact ? 32 : 48}
        weight="fill"
        color={String(theme.typography.colors.primary)}
      />
      <Typography level={compact ? "title-sm" : "h5"} weight={700}>
        {t(kind === "space" ? "nsfwLock.spaceTitle" : "nsfwLock.channelTitle")}
      </Typography>
      <Typography
        level="body-sm"
        textColor="muted"
        style={{ textAlign: "center" }}
      >
        {t("nsfwLock.body")}
      </Typography>
      <Button
        style={{ alignSelf: "center" }}
        color="primary"
        onPress={() => navigate("/settings/privacy" as Href)}
      >
        {t("nsfwLock.openSettings")}
      </Button>
    </Box>
  );
};
