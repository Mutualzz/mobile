import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { ProfileEditorHistoryControls } from "@components/Profile/editor/ProfileEditorHistoryControls";
import { ProfileWidgetGrid } from "@components/Profile/widgets/ProfileWidgetGrid";
import { ProfileWidgetPalette } from "@components/Profile/widgets/editor/ProfileWidgetPalette";
import { ProfileWidgetsEmptyEditor } from "@components/Profile/widgets/editor/ProfileWidgetsEmptyEditor";
import {
  addMobileWidget,
  removeMobileWidget,
  updateMobileWidget,
} from "@components/Profile/widgets/editor/profileWidgetEditor.utils";
import { useWidgetEditSheet } from "@components/Profile/widgets/editor/WidgetEditPage";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppStore } from "@hooks/useStores";
import type { APIMobileProfileBlock } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import type { AccountStore } from "@stores/Account.store";
import type { UserProfile } from "@stores/objects/UserProfile";
import { EyeIcon } from "phosphor-react-native";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedRef } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type WidgetBlocksUpdate = (
  current: APIMobileProfileBlock[],
) => APIMobileProfileBlock[];

export interface ProfileWidgetsEditorHistory {
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
}

interface Props {
  blocks: APIMobileProfileBlock[];
  onChangeBlocks: (
    update: WidgetBlocksUpdate,
    options?: { separate?: boolean },
  ) => void;
  profile: UserProfile;
  account: AccountStore;
  desktopBlockIds: ReadonlySet<string>;
  mainBlocks?: readonly APIMobileProfileBlock[];
  history: ProfileWidgetsEditorHistory;
  saving: boolean;
  canSave: boolean;
  onSave: () => void;
  onPreview?: () => void;
}

export const ProfileWidgetsEditorView = observer(
  ({
    blocks,
    onChangeBlocks,
    profile,
    account,
    desktopBlockIds,
    mainBlocks,
    history,
    saving,
    canSave,
    onSave,
    onPreview,
  }: Props) => {
    const { t } = useTranslation("settings");
    const { theme } = useTheme();
    const app = useAppStore();
    const insets = useSafeAreaInsets();
    const openWidgetEdit = useWidgetEditSheet();
    const scrollRef = useAnimatedRef<Animated.ScrollView>();
    const [arranging, setArranging] = useState(false);

    const changeBlocks = (update: WidgetBlocksUpdate) =>
      onChangeBlocks(update, { separate: true });

    const removeWidget = async (blockId: string) => {
      if (!desktopBlockIds.has(blockId)) {
        changeBlocks((current) => removeMobileWidget(current, blockId));
        return;
      }

      const choice = await app.dialogs.choose({
        title: t("profile.editor.removeWidgetTitle"),
        description: t("profile.editor.removeWidgetDescription"),
        actions: [
          { label: t("profile.editor.hideOnMobile") },
          { label: t("profile.editor.deleteEverywhere"), danger: true },
        ],
      });
      if (choice === 0) {
        changeBlocks((current) =>
          updateMobileWidget(current, blockId, { mobileHidden: true }),
        );
      } else if (choice === 1) {
        changeBlocks((current) => removeMobileWidget(current, blockId));
      }
    };

    const editBlock = (block: APIMobileProfileBlock) =>
      openWidgetEdit(block, profile, {
        onUpdate: (blockId, patch) =>
          onChangeBlocks((current) =>
            updateMobileWidget(current, blockId, patch),
          ),
        onDelete: (blockId) => void removeWidget(blockId),
      });

    return (
      <SettingsScreen
        title={t("profile.editor.editWidgets")}
        contentStyle={styles.screen}
        headerRight={
          <View style={styles.headerActions}>
            <ProfileEditorHistoryControls
              canUndo={history.canUndo}
              canRedo={history.canRedo}
              onUndo={history.undo}
              onRedo={history.redo}
            />
            {onPreview ? (
              <IconButton
                padding={8}
                accessibilityLabel={t("profile.preview")}
                onPress={onPreview}
              >
                <EyeIcon
                  size={20}
                  color={String(theme.typography.colors.primary)}
                />
              </IconButton>
            ) : null}
          </View>
        }
      >
        <Animated.ScrollView
          ref={scrollRef}
          style={styles.screen}
          contentContainerStyle={[
            styles.content,
            blocks.length === 0 ? styles.emptyContent : null,
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {blocks.length === 0 ? (
            <ProfileWidgetsEmptyEditor
              onCopyFromMain={
                mainBlocks && mainBlocks.length > 0
                  ? () => changeBlocks(() => [...mainBlocks])
                  : undefined
              }
            />
          ) : (
            <>
              {arranging ? (
                <View style={styles.arrangeBar}>
                  <Typography
                    level="body-xs"
                    textColor="muted"
                    style={styles.arrangeHint}
                  >
                    {t("profile.editor.arrangeHint")}
                  </Typography>
                  <Button
                    size="sm"
                    color="primary"
                    onPress={() => setArranging(false)}
                  >
                    {t("profile.editor.finishArranging")}
                  </Button>
                </View>
              ) : (
                <Typography level="body-xs" textColor="muted">
                  {t("profile.editor.widgetsHint")}
                </Typography>
              )}
              <ProfileWidgetGrid
                blocks={blocks}
                profile={profile}
                user={account}
                editing={{
                  arranging,
                  scrollableRef: scrollRef,
                  onEdit: editBlock,
                  onStartArranging: () => setArranging(true),
                  onReorder: (next) => changeBlocks(() => next),
                  onDelete: (blockId) => void removeWidget(blockId),
                  onChangeSize: (blockId, size) =>
                    changeBlocks((current) =>
                      updateMobileWidget(current, blockId, { size }),
                    ),
                }}
              />
            </>
          )}
        </Animated.ScrollView>

        <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
          <Typography level="body-sm" weight="bold" style={styles.addLabel}>
            {t("profile.editor.addWidget")}
          </Typography>
          <ProfileWidgetPalette
            onAddWidget={(type) =>
              changeBlocks((current) => addMobileWidget(current, type))
            }
          />
          <View style={styles.saveRow}>
            <Button
              color="primary"
              fullWidth
              disabled={saving || !canSave}
              onPress={onSave}
            >
              {saving ? t("profile.saving") : t("profile.editor.saveProfile")}
            </Button>
          </View>
        </View>
      </SettingsScreen>
    );
  },
);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  content: {
    padding: 16,
    paddingBottom: 24,
    gap: 12,
  },
  arrangeBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  arrangeHint: {
    flex: 1,
  },
  footer: {
    gap: 8,
    paddingTop: 10,
  },
  addLabel: {
    paddingHorizontal: 16,
  },
  saveRow: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
});
