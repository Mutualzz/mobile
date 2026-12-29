import {
  Box,
  CircularProgress,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import type { CommandState } from "@stores/objects/Message";
import { WarningCircleIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

interface Props {
  state: CommandState;
  botName: string;
}

export const CommandStateText = ({ state, botName }: Props) => {
  const { t } = useTranslation("chat");
  const { theme } = useTheme();

  if (state.status === "failed")
    return (
      <Box flexDirection="row" alignItems="center" gap={1}>
        <WarningCircleIcon
          size={16}
          weight="fill"
          color={theme.colors.danger}
        />
        <Typography
          accessibilityRole="alert"
          textColor={theme.colors.danger}
          style={{ flexShrink: 1 }}
        >
          {state.error ?? t("commands.noResponse", { name: botName })}
        </Typography>
      </Box>
    );

  return (
    <Box flexDirection="row" alignItems="center" gap={1.5}>
      <CircularProgress size={16} />
      <Typography
        accessibilityLiveRegion="polite"
        textColor="muted"
        style={{ flexShrink: 1 }}
      >
        {state.status === "thinking"
          ? t("commands.thinking", { name: botName })
          : t("commands.sending")}
      </Typography>
    </Box>
  );
};
