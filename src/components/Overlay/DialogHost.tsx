import { ConfirmSheet } from "@components/ConfirmSheet";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

export const DialogHost = observer(() => {
  const { t } = useTranslation("common");
  const app = useAppStore();
  const dialog = app.dialogs.current;
  const dialogId = dialog?.id ?? null;
  const chosenIndexRef = useRef<number | null>(null);
  const reducedMotion = app.settings?.reducedMotion ?? false;

  useEffect(() => {
    chosenIndexRef.current = null;
  }, [dialogId]);

  const close = () => {
    if (dialogId === null) return;
    app.dialogs.finish(dialogId, chosenIndexRef.current);
  };

  const content = dialog ? (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={dialog.cancelLabel ?? t("cancel")}
        style={[StyleSheet.absoluteFill, styles.backdrop]}
        onPress={close}
      />
      <Paper elevation={3} accessibilityViewIsModal style={styles.card}>
        <ConfirmSheet
          key={dialog.id}
          title={dialog.title}
          description={dialog.description}
          cancelLabel={dialog.cancelLabel}
          actions={dialog.actions.map((action, index) => ({
            label: action.label,
            danger: action.danger,
            onConfirm: async () => {
              await action.onConfirm?.();
              chosenIndexRef.current = index;
            },
          }))}
          onClose={close}
        />
      </Paper>
    </View>
  ) : null;

  if (Platform.OS === "ios") {
    if (!content) return null;
    return (
      <Animated.View
        key={dialog?.id}
        entering={reducedMotion ? undefined : FadeIn.duration(150)}
        exiting={reducedMotion ? undefined : FadeOut.duration(120)}
        style={StyleSheet.absoluteFill}
      >
        {content}
      </Animated.View>
    );
  }

  return (
    <Modal
      visible={!!dialog}
      transparent
      animationType={reducedMotion ? "none" : "fade"}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
    >
      {content}
    </Modal>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  backdrop: {
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  card: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 12,
  },
});
