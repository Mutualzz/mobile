import { GifPickerContent } from "@components/Expression/GifPicker";
import { StickerPickerContent } from "@components/Expression/StickerPickerContent";
import { AppleMusicAttribution } from "@components/Profile/AppleMusicAttribution";
import {
  ProfileDrawCanvas,
  renderStrokesToSvg,
} from "@components/Profile/widgets/editor/ProfileDrawCanvas";
import { PROFILE_DRAW_CANVAS_SIZE } from "@components/Profile/widgets/editor/drawCanvas.constants";
import { parseDrawCanvasState } from "@components/Profile/widgets/editor/drawCanvas.utils";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type {
  APIMobileProfileBlock,
  APIProfileMusicSearchTrack,
} from "@mutualzz/types";
import { resolveGifImageBlockSrc } from "@mutualzz/ui-core";
import { InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import type { Expression } from "@stores/objects/Expression";
import { useQuery } from "@tanstack/react-query";
import { useScaledProfileMusicSizes } from "@utils/accessibilityLayout";
import type { GifResult } from "@utils/gifs";
import { Image } from "expo-image";
import {
  ArrowLeftIcon,
  MagnifyingGlassIcon,
  MusicNotesIcon,
} from "phosphor-react-native";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MIN_SEARCH_LENGTH = 3;
const SEARCH_DEBOUNCE_MS = 350;
const SEARCH_STALE_MS = 60_000;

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

function TrackArt({ image }: { image?: string | null }) {
  const { theme } = useTheme();
  const musicSizes = useScaledProfileMusicSizes();

  return (
    <View
      style={[
        styles.trackArt,
        {
          width: musicSizes.trackArt,
          height: musicSizes.trackArt,
          backgroundColor: theme.colors.background,
        },
      ]}
    >
      {image ? (
        <Image
          source={{ uri: image }}
          style={styles.trackImage}
          contentFit="cover"
          cachePolicy="memory-disk"
          recyclingKey={image}
        />
      ) : (
        <MusicNotesIcon size={18} color={theme.typography.colors.muted} />
      )}
    </View>
  );
}

const MusicSearchPage = ({
  onSelect,
}: {
  onSelect: (track: APIProfileMusicSearchTrack) => void;
}) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const page = useSheetPage();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < MIN_SEARCH_LENGTH) {
      setDebouncedQuery("");
      return;
    }
    const timer = setTimeout(
      () => setDebouncedQuery(trimmed),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [query]);

  const trimmedQuery = query.trim();
  const isDebouncing =
    trimmedQuery.length >= MIN_SEARCH_LENGTH && trimmedQuery !== debouncedQuery;

  const { data, isFetching } = useQuery({
    queryKey: ["profile-music-block-search", debouncedQuery],
    enabled: debouncedQuery.length >= MIN_SEARCH_LENGTH,
    staleTime: SEARCH_STALE_MS,
    queryFn: () => app.profiles.searchMusic(debouncedQuery),
  });

  const tracks = data?.tracks ?? [];
  const showResults = debouncedQuery.length >= MIN_SEARCH_LENGTH;
  const busy = isDebouncing || isFetching;

  const status =
    trimmedQuery.length > 0 && trimmedQuery.length < MIN_SEARCH_LENGTH
      ? t("profile.music.typeAtLeast", { min: MIN_SEARCH_LENGTH })
      : showResults && busy
        ? t("profile.music.searching")
        : showResults && tracks.length === 0
          ? t("profile.music.noTracksFound")
          : null;

  return (
    <SheetPage scrollable={false}>
      <View style={styles.searchBody}>
        <InputDefault
          value={query}
          onChangeText={setQuery}
          placeholder={t("profile.inspector.songOrArtist")}
          startDecorator={<MagnifyingGlassIcon size={16} />}
          autoFocus
          autoCorrect={false}
        />
        {status ? (
          <Typography level="body-xs" textColor="muted">
            {status}
          </Typography>
        ) : null}
        <ScrollView
          style={styles.fill}
          contentContainerStyle={styles.results}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {showResults && !busy && tracks.length > 0 ? (
            <>
              <SheetSection>
                {tracks.map((track) => (
                  <SheetRow
                    key={`${track.source}-${track.id}`}
                    label={track.name}
                    description={`${track.artists} · ${
                      track.previewUrl
                        ? t("profile.music.preview30s")
                        : t("profile.music.noPreview")
                    }`}
                    start={<TrackArt image={track.image} />}
                    disabled={!track.previewUrl}
                    onPress={() => {
                      onSelect(track);
                      page.pop();
                    }}
                  />
                ))}
              </SheetSection>
              <AppleMusicAttribution showBadge={false} />
            </>
          ) : null}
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
  trackArt: {
    borderRadius: 8,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  trackImage: {
    width: "100%",
    height: "100%",
  },
});
