import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheetPage } from "@hooks/useSheet";
import { Typography } from "@mutualzz/ui-native";
import { useEffect, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

interface SheetConfirmPageProps {
  description?: string;
  descriptionNode?: ReactNode;
  children?: ReactNode;
  confirmLabel: string;
  pendingLabel?: string;
  danger?: boolean;
  pending?: boolean;
  confirmDisabled?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel?: () => void;
}

export function SheetConfirmPage({
  description,
  descriptionNode,
  children,
  confirmLabel,
  pendingLabel,
  danger = true,
  pending = false,
  confirmDisabled = false,
  error,
  onConfirm,
  onCancel,
}: SheetConfirmPageProps) {
  const { setDismissible } = useSheetPage();

  useEffect(() => {
    setDismissible(!pending);
  }, [pending, setDismissible]);

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={confirmLabel}
          pendingLabel={pendingLabel}
          pending={pending}
          disabled={confirmDisabled}
          danger={danger}
          onPress={onConfirm}
          onCancel={onCancel}
        />
      }
    >
      <View style={styles.body}>
        {descriptionNode ? (
          descriptionNode
        ) : description ? (
          <Typography level="body-sm" textColor="muted">
            {description}
          </Typography>
        ) : null}
        {children}
        {error ? (
          <Typography
            level="body-sm"
            color="danger"
            variant="plain"
            accessibilityLiveRegion="polite"
          >
            {error}
          </Typography>
        ) : null}
      </View>
    </SheetPage>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 16,
  },
});
