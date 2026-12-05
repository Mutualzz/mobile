import { Button } from "@components/Button";
import { useSheetPage } from "@hooks/useSheet";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

interface SheetFooterProps {
  label: string;
  pendingLabel?: string;
  pending?: boolean;
  disabled?: boolean;
  danger?: boolean;
  onPress: () => void;
  onCancel?: () => void;
}

export function SheetFooter({
  label,
  pendingLabel,
  pending = false,
  disabled = false,
  danger = false,
  onPress,
  onCancel,
}: SheetFooterProps) {
  const { t } = useTranslation("common");
  const page = useSheetPage();
  const mainLabel = pending && pendingLabel ? pendingLabel : label;

  const mainButton = (
    <Button
      color={danger ? "danger" : "primary"}
      variant="solid"
      fullWidth={!danger}
      expand={danger}
      disabled={disabled || pending}
      onPress={onPress}
    >
      {mainLabel}
    </Button>
  );

  if (!danger) return mainButton;

  return (
    <View style={styles.row}>
      <Button
        color="neutral"
        variant="soft"
        expand
        disabled={pending}
        onPress={onCancel ?? page.pop}
      >
        {t("cancel")}
      </Button>
      {mainButton}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 8,
  },
});
