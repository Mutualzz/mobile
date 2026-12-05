import { useAppStore } from "@hooks/useStores";
import { useNavigation } from "expo-router";
import { usePreventRemove } from "expo-router/react-navigation";
import { useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";

export function useLeaveWithoutSavingGuard(hasUnsavedChanges: boolean) {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const navigation = useNavigation();
  const skipGuardRef = useRef(false);
  const confirmOpenRef = useRef(false);

  usePreventRemove(hasUnsavedChanges, ({ data }) => {
    if (skipGuardRef.current) {
      navigation.dispatch(data.action);
      return;
    }

    if (confirmOpenRef.current) return;
    confirmOpenRef.current = true;

    void app.dialogs
      .confirm({
        title: t("profile.editor.leaveTitle"),
        description: t("profile.editor.leaveDescription"),
        confirmLabel: t("profile.editor.leaveConfirm"),
        cancelLabel: t("profile.editor.keepEditing"),
        danger: true,
      })
      .then((confirmed) => {
        confirmOpenRef.current = false;
        if (confirmed) navigation.dispatch(data.action);
      });
  });

  return useCallback(() => {
    skipGuardRef.current = true;
  }, []);
}
