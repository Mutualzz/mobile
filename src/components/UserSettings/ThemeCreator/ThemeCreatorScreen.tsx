import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useLeaveWithoutSavingGuard } from "@hooks/useLeaveWithoutSavingGuard";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { ArrowUUpLeftIcon, ArrowUUpRightIcon } from "phosphor-react-native";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ThemeCreatorLibraryActions,
  ThemeCreatorReportButton,
} from "./ThemeCreatorLibraryActions";
import { useThemeCreatorSheets } from "./ThemeCreatorPages";
import { useThemeCreatorActions } from "./useThemeCreatorActions";

export const ThemeCreatorHistoryButtons = observer(() => {
  const { t } = useTranslation("common");
  const app = useAppStore();
  const { canUndo, canRedo, undo, redo } = app.themeCreator;

  return (
    <View style={styles.historyButtons}>
      <ThemeCreatorReportButton />
      <IconButton
        padding={6}
        disabled={!canUndo}
        onPress={undo}
        accessibilityLabel={t("undo")}
      >
        <ArrowUUpLeftIcon size={20} weight="bold" />
      </IconButton>
      <IconButton
        padding={6}
        disabled={!canRedo}
        onPress={redo}
        accessibilityLabel={t("redo")}
      >
        <ArrowUUpRightIcon size={20} weight="bold" />
      </IconButton>
    </View>
  );
});

export const ThemeCreatorScreen = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const insets = useSafeAreaInsets();
  const creator = app.themeCreator;
  const { values, errors, submitError, isDirty, nameEmpty, spaceId } = creator;
  const errorMessage = Object.values(errors).join("\n") || submitError;
  const { ownedByUser, draftExists, isSaving, saveDraft, publish, update } =
    useThemeCreatorActions();
  const {
    openLibrary,
    openDetails,
    openBase,
    openFeedback,
    openTypography,
    openAdaptive,
    openWallpaper,
  } = useThemeCreatorSheets();

  const { navigate } = useAppNavigation();
  const openPreview = () =>
    navigate(
      spaceId
        ? `/(tabs)/spaces/${spaceId}/settings/theme-creator-preview`
        : "/settings/theme-creator-preview",
    );

  useLeaveWithoutSavingGuard(isDirty);

  const viewingLibraryTheme = creator.loadedType === "library";

  useEffect(() => {
    if (creator.takeStartPage() === "library") openLibrary();
  }, [creator, openLibrary]);

  const wallpaperRow = (
    <SheetRow
      key="wallpaper"
      label={t("themeCreator.pages.wallpaper")}
      caret
      onPress={openWallpaper}
    />
  );

  const colorRows = values.adaptive
    ? [
        <SheetRow
          key="adaptive"
          label={t("themeCreator.pages.adaptive")}
          caret
          onPress={openAdaptive}
        />,
        wallpaperRow,
      ]
    : [
        <SheetRow
          key="base"
          label={t("themeCreator.pages.base")}
          caret
          onPress={openBase}
        />,
        wallpaperRow,
        <SheetRow
          key="feedback"
          label={t("themeCreator.pages.feedback")}
          caret
          onPress={openFeedback}
        />,
        <SheetRow
          key="typography"
          label={t("themeCreator.pages.typography")}
          caret
          onPress={openTypography}
        />,
      ];

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        <SheetSections>
          <SheetSection label={t("themeCreator.categories.general")}>
            <SheetRow
              label={t("themeCreator.pages.library")}
              caret
              onPress={openLibrary}
            />
            <SheetRow
              label={t("themeCreator.pages.details")}
              caret
              onPress={openDetails}
            />
          </SheetSection>
          <SheetSection label={t("themeCreator.categories.colors")}>
            {colorRows}
          </SheetSection>
        </SheetSections>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
        {errorMessage ? (
          <Typography
            level="body-sm"
            color="danger"
            variant="plain"
            accessibilityLiveRegion="polite"
          >
            {errorMessage}
          </Typography>
        ) : null}
        <View style={styles.footerRow}>
          <Button
            expand
            variant="soft"
            color="neutral"
            disabled={!isDirty}
            onPress={creator.resetToBaseTheme}
          >
            {t("themeCreator.actions.reset")}
          </Button>
          {ownedByUser || viewingLibraryTheme ? null : (
            <Button
              expand
              variant="soft"
              color="warning"
              disabled={nameEmpty || !isDirty}
              onPress={saveDraft}
            >
              {draftExists
                ? t("themeCreator.actions.updateDraft")
                : t("themeCreator.actions.saveDraft")}
            </Button>
          )}
        </View>
        <ThemeCreatorLibraryActions ownedByUser={ownedByUser} />
        <View style={styles.footerRow}>
          <Button expand variant="soft" onPress={openPreview}>
            {t("profile.preview")}
          </Button>
          {viewingLibraryTheme ? null : (
            <Button
              expand
              color="primary"
              disabled={nameEmpty || (ownedByUser && !isDirty) || isSaving}
              onPress={ownedByUser ? update : publish}
            >
              {ownedByUser
                ? t("themeCreator.actions.update")
                : t("themeCreator.actions.publish")}
            </Button>
          )}
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  historyButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  screen: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  footer: {
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  footerRow: {
    flexDirection: "row",
    gap: 8,
  },
});
