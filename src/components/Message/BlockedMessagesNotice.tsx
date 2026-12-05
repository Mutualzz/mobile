import { Box, Typography } from "@mutualzz/ui-native";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

interface Props {
  count?: number;
  isExpanded?: boolean;
  onToggle: () => void;
}

export const BlockedMessagesNotice = ({
  count = 1,
  isExpanded = false,
  onToggle,
}: Props) => {
  const { t } = useTranslation("chat");

  return (
    <Box style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Typography level="body-sm" textColor="secondary">
        {t("blockedMessages.count", { count })}
      </Typography>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isExpanded }}
        hitSlop={8}
        onPress={onToggle}
      >
        <Typography level="body-sm" textColor="accent">
          {t(isExpanded ? "blockedMessages.hide" : "blockedMessages.show")}
        </Typography>
      </Pressable>
    </Box>
  );
};
