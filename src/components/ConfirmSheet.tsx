import { Button } from "@components/Button";
import { formatRestError } from "@mutualzz/client";
import { Box, Typography } from "@mutualzz/ui-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

export interface ConfirmSheetAction {
  label: string;
  danger?: boolean;
  onConfirm: () => Promise<unknown>;
}

interface Props {
  title: string;
  description?: string;
  actions: ConfirmSheetAction[];
  cancelLabel?: string;
  onClose: () => void;
}

export const ConfirmSheet = ({
  title,
  description,
  actions,
  cancelLabel,
  onClose,
}: Props) => {
  const { t } = useTranslation("common");
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const stacked = actions.length > 1;

  const runAction = async (action: ConfirmSheetAction, index: number) => {
    setPendingIndex(index);
    setErrorMessage(null);
    try {
      await action.onConfirm();
      onClose();
    } catch (error) {
      setErrorMessage(formatRestError(error, t("errors.unknown")));
      setPendingIndex(null);
    }
  };

  const actionButtons = actions.map((action, index) => (
    <Button
      key={action.label}
      color={action.danger ? "danger" : "primary"}
      variant={action.danger ? "solid" : "soft"}
      expand={!stacked}
      fullWidth={stacked}
      loading={pendingIndex === index}
      disabled={pendingIndex !== null}
      onPress={() => void runAction(action, index)}
    >
      {action.label}
    </Button>
  ));

  const cancelButton = (
    <Button
      variant="soft"
      expand={!stacked}
      fullWidth={stacked}
      disabled={pendingIndex !== null}
      onPress={onClose}
    >
      {cancelLabel ?? t("cancel")}
    </Button>
  );

  return (
    <View style={{ width: "100%", padding: 16, gap: 12 }}>
      <Typography level="body-md" weight={700}>
        {title}
      </Typography>
      {description && (
        <Typography level="body-sm" textColor="muted">
          {description}
        </Typography>
      )}
      {errorMessage && (
        <Typography level="body-sm" color="danger" variant="plain">
          {errorMessage}
        </Typography>
      )}
      {stacked ? (
        <Box style={{ gap: 8 }}>
          {actionButtons}
          {cancelButton}
        </Box>
      ) : (
        <Box style={{ flexDirection: "row", gap: 8 }}>
          {cancelButton}
          {actionButtons}
        </Box>
      )}
    </View>
  );
};
