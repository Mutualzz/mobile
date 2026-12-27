import { GifPickerContent } from "@components/Expression/GifPicker";
import { StickerPickerContent } from "@components/Expression/StickerPickerContent";
import {
  ProfileMusicSearchField,
  ProfileMusicSearchResults,
  useProfileMusicSearch,
} from "@components/Profile/ProfileMusicSearch";
import {
  ProfileDrawCanvas,
  renderStrokesToSvg,
} from "@components/Profile/widgets/editor/ProfileDrawCanvas";
import { PROFILE_DRAW_CANVAS_SIZE } from "@components/Profile/widgets/editor/drawCanvas.constants";
import { parseDrawCanvasState } from "@components/Profile/widgets/editor/drawCanvas.utils";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type {
  APIMobileProfileBlock,
  APIProfileMusicSearchTrack,
} from "@mutualzz/types";
import { resolveGifImageBlockSrc } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import type { Expression } from "@stores/objects/Expression";
import type { GifResult } from "@utils/gifs";
import { ArrowLeftIcon } from "phosphor-react-native";
import { observer } from "mobx-react-lite";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type DrawBlock = Extract<APIMobileProfileBlock, { type: "draw" }>;

export const WidgetDrawModal = observer(
  ({
    block,
    visible,
    onClose,
    onSave,
  }: {
    block: DrawBlock;
    visible: boolean;
    onClose: () => void;
    onSave: (patch: Record<string, unknown>) => void;
  }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const { theme } = useTheme();
    const insets = useSafeAreaInsets();
    const reducedMotion = app.settings?.reducedMotion ?? false;

    return (
      <Modal
        visible={visible}
        animationType={reducedMotion ? "none" : "slide"}
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={onClose}
      >
        <View
          style={[
            styles.drawScreen,
            {
              backgroundColor: String(theme.colors.background),
              paddingTop: insets.top,
              paddingBottom: insets.bottom + 16,
            },
          ]}
        >
          <View style={styles.drawHeader}>
            <Pressable
              hitSlop={11}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t("profile.inspector.back")}
            >
              <ArrowLeftIcon
                size={22}
                weight="bold"
                color={theme.typography.colors.primary}
              />
            </Pressable>
            <Typography
              level="body-lg"
              weight="bold"
              truncate="single"
              style={styles.fill}
            >
              {t("profile.blocks.draw")}
            </Typography>
          </View>
          {visible ? (
            <View style={styles.drawBody}>
              <ProfileDrawCanvas
                initial={parseDrawCanvasState(
                  block.paths,
                  block.backgroundColor,
                  block.svgData,
                )}
                onCancel={onClose}
                onSave={(state) => {
                  onSave({
                    paths: JSON.stringify({
                      ...state,
                      canvasSize: state.canvasSize ?? PROFILE_DRAW_CANVAS_SIZE,
                    }),
                    svgData: renderStrokesToSvg(state),
                    backgroundColor: state.backgroundColor,
                  });
                  onClose();
                }}
              />
            </View>
          ) : null}
        </View>
      </Modal>
    );
  },
);

const GifPage = ({ onSelect }: { onSelect: (src: string) => void }) => {
  const page = useSheetPage();

  return (
    <SheetPage scrollable={false}>
      <View style={styles.fill}>
        <GifPickerContent
          active
          onSelectGif={(gif: GifResult) => {
            onSelect(resolveGifImageBlockSrc(gif));
            page.pop();
          }}
        />
      </View>
    </SheetPage>
  );
};

export function useWidgetGifPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("settings");

  return useCallback(
    (onSelect: (src: string) => void) =>
      push(<GifPage onSelect={onSelect} />, {
        key: "widget-gif",
        title: t("profile.inspector.chooseGif"),
        size: "tall",
      }),
    [push, t],
  );
}

const StickerPage = ({
  onSelect,
}: {
  onSelect: (sticker: Expression) => void;
}) => {
  const page = useSheetPage();

  return (
    <SheetPage scrollable={false}>
      <View style={styles.fill}>
        <StickerPickerContent
          active
          profileMode
          onSelectSticker={(sticker) => {
            onSelect(sticker);
            page.pop();
          }}
        />
      </View>
    </SheetPage>
  );
};

export function useWidgetStickerPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("settings");

  return useCallback(
    (onSelect: (sticker: Expression) => void) =>
      push(<StickerPage onSelect={onSelect} />, {
        key: "widget-sticker",
        title: t("profile.inspector.chooseSticker"),
        size: "tall",
      }),
    [push, t],
  );
}

const MusicSearchPage = ({
  onSelect,
}: {
  onSelect: (track: APIProfileMusicSearchTrack) => void;
}) => {
  const page = useSheetPage();
  const search = useProfileMusicSearch();

  return (
    <SheetPage scrollable={false}>
      <View style={styles.searchBody}>
        <ProfileMusicSearchField search={search} autoFocus />
        <ScrollView
          style={styles.fill}
          contentContainerStyle={styles.results}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <ProfileMusicSearchResults
            search={search}
            onSelect={(track) => {
              onSelect(track);
              page.pop();
            }}
          />
        </ScrollView>
      </View>
    </SheetPage>
  );
};

export function useWidgetMusicSearchPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("settings");

  return useCallback(
    (onSelect: (track: APIProfileMusicSearchTrack) => void) =>
      push(<MusicSearchPage onSelect={onSelect} />, {
        key: "widget-music-search",
        title: t("profile.editor.searchForSong"),
        size: "tall",
      }),
    [push, t],
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  drawScreen: {
    flex: 1,
  },
  drawHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  drawBody: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  searchBody: {
    flex: 1,
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  results: {
    gap: 8,
    paddingBottom: 24,
  },
});
