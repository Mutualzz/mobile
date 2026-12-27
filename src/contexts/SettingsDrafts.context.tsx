import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { useLeaveWithoutSavingGuard } from "@hooks/useLeaveWithoutSavingGuard";
import { useAppStore } from "@hooks/useStores";
import { Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { useKeyboardContext } from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface SettingsDraftEntry {
  saving: boolean;
  canSave: boolean;
  onSave: () => void;
  onReset: () => void;
}

interface SettingsDraftsContextValue {
  setDraft: (id: string, draft: SettingsDraftEntry | null) => void;
  skipLeaveGuard: () => void;
}

const SettingsDraftsContext = createContext<SettingsDraftsContextValue | null>(
  null,
);

interface SettingsDraftOptions {
  dirty: boolean;
  saving?: boolean;
  canSave?: boolean;
  onSave: () => void;
  onReset: () => void;
}

export function useSettingsDraft({
  dirty,
  saving = false,
  canSave = true,
  onSave,
  onReset,
}: SettingsDraftOptions) {
  const id = useId();
  const context = useContext(SettingsDraftsContext);
  const setDraft = context?.setDraft;
  const handlersRef = useRef({ onSave, onReset });

  useEffect(() => {
    handlersRef.current = { onSave, onReset };
  });

  useEffect(() => {
    if (!dirty || !setDraft) return;

    setDraft(id, {
      saving,
      canSave,
      onSave: () => handlersRef.current.onSave(),
      onReset: () => handlersRef.current.onReset(),
    });

    return () => setDraft(id, null);
  }, [id, dirty, saving, canSave, setDraft]);
}

export function useSkipLeaveGuard() {
  return useContext(SettingsDraftsContext)?.skipLeaveGuard;
}

export function SettingsDraft(options: SettingsDraftOptions) {
  useSettingsDraft(options);
  return null;
}

const SettingsUnsavedBar = observer(
  ({ drafts }: { drafts: SettingsDraftEntry[] }) => {
    const { t } = useTranslation();
    const app = useAppStore();
    const insets = useSafeAreaInsets();
    const { height: keyboardHeight } = useKeyboardContext().reanimated;
    const bottomInset = insets.bottom;

    const keyboardStyle = useAnimatedStyle(() => ({
      paddingBottom: Math.max(-keyboardHeight.value, bottomInset) + 12,
    }));

    const saving = drafts.some((draft) => draft.saving);
    const canSave = drafts.every((draft) => draft.canSave);

    return (
      <Animated.View style={[styles.barWrap, keyboardStyle]}>
        <Paper
          variant="elevation"
          elevation={app.settings?.preferEmbossed ? 5 : 3}
          accessibilityRole="alert"
          style={styles.bar}
        >
          <Typography level="body-sm" style={styles.barText}>
            {t("space:roles.unsavedChanges")}
          </Typography>
          <View style={styles.barActions}>
            <Button
              color="danger"
              variant="plain"
              disabled={saving}
              onPress={() => drafts.forEach((draft) => draft.onReset())}
            >
              {t("common:reset")}
            </Button>
            <Button
              color="success"
              variant="solid"
              disabled={saving || !canSave}
              onPress={() => drafts.forEach((draft) => draft.onSave())}
            >
              {t("common:saveChanges")}
            </Button>
          </View>
        </Paper>
      </Animated.View>
    );
  },
);

export function SettingsDraftsProvider({ children }: PropsWithChildren) {
  const [draftMap, setDraftMap] = useState<Record<string, SettingsDraftEntry>>(
    {},
  );

  const setDraft = useCallback(
    (id: string, draft: SettingsDraftEntry | null) =>
      setDraftMap((current) => {
        if (draft) return { ...current, [id]: draft };
        if (!(id in current)) return current;
        const { [id]: _removed, ...rest } = current;
        return rest;
      }),
    [],
  );

  const drafts = Object.values(draftMap);
  const skipLeaveGuard = useLeaveWithoutSavingGuard(drafts.length > 0);

  const value = useMemo(
    () => ({ setDraft, skipLeaveGuard }),
    [setDraft, skipLeaveGuard],
  );

  return (
    <SettingsDraftsContext.Provider value={value}>
      <View style={styles.content}>{children}</View>
      {drafts.length > 0 ? <SettingsUnsavedBar drafts={drafts} /> : null}
    </SettingsDraftsContext.Provider>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    minWidth: 0,
  },
  barWrap: {
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    borderRadius: 12,
    paddingVertical: 8,
    paddingLeft: 16,
    paddingRight: 8,
  },
  barText: {
    flex: 1,
    minWidth: 0,
  },
  barActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
});
