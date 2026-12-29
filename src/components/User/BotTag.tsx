import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { isBotUser } from "@utils/botUser";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  user?: Parameters<typeof isBotUser>[0];
}

export const BotTag = observer(({ user }: Props) => {
  const { t } = useTranslation("common");
  const { theme } = useTheme();

  if (!isBotUser(user)) return null;

  return (
    <Box
      px={1}
      style={{
        flexShrink: 0,
        borderRadius: 4,
        backgroundColor: formatColor(theme.colors.primary, {
          alpha: 18,
          format: "hexa",
        }),
      }}
    >
      <Typography
        level="label-xs"
        weight={700}
        style={{ color: theme.colors.primary, lineHeight: undefined }}
      >
        {t("botTag")}
      </Typography>
    </Box>
  );
});
