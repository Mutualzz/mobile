import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { EyeIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

interface Props {
  onDismiss: () => void;
}

export const EphemeralFooter = ({ onDismiss }: Props) => {
  const { t } = useTranslation("chat");
  const { theme } = useTheme();

  return (
    <Box pt={0.5} flexDirection="row" alignItems="center" gap={1.5}>
      <EyeIcon size={14} color={theme.typography.colors.secondary} />
      <Typography level="label-xs" textColor="secondary">
        {t("system.ephemeralOnlyYou")}
      </Typography>
      <Pressable onPress={onDismiss} hitSlop={8} accessibilityRole="button">
        <Typography level="label-xs" textColor="accent">
          {t("system.dismissMessage")}
        </Typography>
      </Pressable>
    </Box>
  );
};
