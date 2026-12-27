import { Button } from "@components/Button";
import { useSpaceRulesSheet } from "@components/SpaceRules/SpaceRulesPage";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { ScrollIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

interface Props {
  space: Space;
}

export const RulesNotice = observer(({ space }: Props) => {
  const { t } = useTranslation("chat");
  const { theme } = useTheme();
  const openRules = useSpaceRulesSheet();

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      gap={0.75}
      ml="auto"
      style={{ flexShrink: 1 }}
    >
      <ScrollIcon size={14} weight="fill" color={theme.colors.primary} />
      <Typography level="body-xs" textColor="muted" style={{ flexShrink: 1 }}>
        {t("composer.rulesNotice")}
      </Typography>
      <Button
        size="sm"
        variant="soft"
        color="primary"
        onPress={() => openRules(space)}
      >
        {t("composer.readRules")}
      </Button>
    </Box>
  );
});
