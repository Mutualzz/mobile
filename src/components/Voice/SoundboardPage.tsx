import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  type APIExpression,
  ExpressionType,
  type HttpException,
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import {
  Box,
  InputDefault,
  Slider,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import type { Expression } from "@stores/objects/Expression";
import { soundPreview, usePreviewingId } from "@utils/soundPreview";
import { useMutation, useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import {
  ClockIcon,
  LockSimpleIcon,
  MagnifyingGlassIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  StarIcon,
  StopIcon,
  TrendUpIcon,
} from "phosphor-react-native";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet } from "react-native";

const SHORTLIST_SIZE = 6;
const TILE_COLUMNS = 3;
const RAIL_ICON_SIZE = 36;

interface SoundSection {
  id: string;
  title: string;
  icon: ReactNode;
  railIcon: ReactNode;
  sounds: Expression[];
  locked?: boolean;
}

const byName = (first: Expression, second: Expression) =>
  first.name.localeCompare(second.name);

const chunk = <Item,>(items: Item[], size: number) => {
  const rows: Item[][] = [];
  for (let i = 0; i < items.length; i += size)
    rows.push(items.slice(i, i + size));
  return rows;
};

const SoundActionsPage = observer(({ sound }: { sound: Expression }) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const previewingId = usePreviewingId();
  const previewing = previewingId === sound.id;
  const favorite = app.settings?.isFavoriteSound(sound.id) ?? false;

  useEffect(() => () => soundPreview.stop(), []);

  return (
    <SheetPage>
      <SheetSection>
        <SheetRow
          label={t("voice.soundboard.preview")}
          icon={previewing ? StopIcon : SpeakerHighIcon}
          onPress={() =>
            soundPreview.toggle({
              id: sound.id,
              uri: sound.soundUrl,
              volume: sound.volume,
            })
          }
        />
        <SheetRow
          label={
            favorite
              ? t("voice.soundboard.unfavorite")
              : t("voice.soundboard.favorite")
          }
          icon={StarIcon}
          iconWeight={favorite ? "fill" : "regular"}
          onPress={() => app.settings?.toggleFavoriteSound(sound.id)}
        />
      </SheetSection>
    </SheetPage>
  );
});

interface SoundTileProps {
  sound: Expression;
  locked: boolean;
  disabled: boolean;
  onPlay: () => void;
  onLongPress: () => void;
}

const SoundTile = observer(
  ({ sound, locked, disabled, onPlay, onLongPress }: SoundTileProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const favorite = app.settings?.isFavoriteSound(sound.id) ?? false;
    const hasEmoji = Boolean(sound.emojiId || sound.emojiName);
    const dimmed = locked || disabled;
    const subtle = (alpha: number) =>
      formatColor(theme.typography.colors.primary, { alpha, format: "hexa" });

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("voice.soundboard.play", { name: sound.name })}
        accessibilityState={{ disabled: dimmed }}
        disabled={locked}
        onPress={disabled ? undefined : onPlay}
        onLongPress={onLongPress}
        style={({ pressed }) => [
          styles.tile,
          {
            borderColor: subtle(12),
            backgroundColor: pressed && !dimmed ? subtle(8) : "transparent",
          },
        ]}
      >
        <Box
          px={2}
          gap={2}
          style={[styles.tileContent, { opacity: dimmed ? 0.45 : 1 }]}
        >
          <Box style={[styles.emojiBadge, { backgroundColor: subtle(6) }]}>
            {hasEmoji ? (
              <ForumTagEmoji
                emojiId={sound.emojiId}
                emojiName={sound.emojiName}
                size={24}
              />
            ) : (
              <SpeakerHighIcon
                size={20}
                weight="fill"
                color={theme.typography.colors.muted}
              />
            )}
          </Box>
          <Typography
            level="body-sm"
            weight={600}
            numberOfLines={1}
            style={styles.centerText}
          >
            {sound.name}
          </Typography>
        </Box>
        {locked ? (
          <LockSimpleIcon
            weight="fill"
            size={14}
            color={theme.typography.colors.primary}
            style={styles.tileCorner}
          />
        ) : favorite ? (
          <StarIcon
            weight="fill"
            size={12}
            color={theme.colors.warning}
            style={styles.tileCorner}
          />
        ) : null}
      </Pressable>
    );
  },
);

const RailGlyph = ({ children }: { children: ReactNode }) => {
  const { theme } = useTheme();
  return (
    <Box
      style={[
        styles.railGlyph,
        {
          backgroundColor: formatColor(theme.typography.colors.primary, {
            alpha: 8,
            format: "hexa",
          }),
        },
      ]}
    >
      {children}
    </Box>
  );
};

export const SoundboardPage = observer(() => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const { theme } = useTheme();
  const { push } = useSheetPage();
  const [search, setSearch] = useState("");
  const [showVolume, setShowVolume] = useState(false);
  const bodyRef = useRef<ScrollView>(null);
  const sectionOffsets = useRef(new Map<string, number>());
  const { voice } = app;
  const account = app.account;
  const channel = voice.channel;
  const currentSpaceId = voice.currentSpaceId
    ? String(voice.currentSpaceId)
    : null;
  const currentSpace = currentSpaceId ? app.spaces.get(currentSpaceId) : null;
  const me = currentSpace?.members.me;

  useEffect(() => () => soundPreview.stop(), []);

  const { isLoading } = useQuery({
    queryKey: ["soundboard-sounds", "@me"],
    queryFn: async () => {
      const sounds = await app.rest.get<APIExpression[]>("/soundboard/sounds");
      app.expressions.addAll(sounds);
      return sounds;
    },
  });

  const { data: topSoundIds = [] } = useQuery({
    queryKey: ["soundboard-top", currentSpaceId],
    enabled: !!currentSpaceId,
    queryFn: () =>
      app.rest.get<string[]>("/soundboard/top", { spaceId: currentSpaceId! }),
  });

  const { mutate: playSound, isPending } = useMutation({
    mutationKey: ["play-soundboard-sound", channel?.id],
    mutationFn: (soundId: string) =>
      app.rest.post(`/channels/${channel!.id}/send-soundboard-sound`, {
        soundId,
      }),
    onSuccess: (_, soundId) => voice.recordSoundboardPlay(soundId),
    onError: (error: HttpException) =>
      app.toasts.error(error.message || t("voice.soundboard.playFailed")),
  });

  const canUseSoundboard = currentSpace
    ? (me?.hasPermission("UseSoundboard", channel ?? undefined) ?? false)
    : true;
  const canUseExternal = currentSpace
    ? (me?.hasPermission("UseExternalSounds", channel ?? undefined) ?? false)
    : true;
  const deafened = voice.effectiveSelfDeaf;
  const spaceMuted = voice.spaceMute;

  const query = search.trim().toLowerCase();
  const sounds = app.expressions.all.filter(
    (expression) =>
      expression.type === ExpressionType.Sound &&
      (expression.spaceId || expression.authorId === account?.id) &&
      (!query || expression.name.toLowerCase().includes(query)),
  );
  const soundsById = new Map(sounds.map((sound) => [sound.id, sound]));
  const pickSounds = (soundIds: readonly string[], limit?: number) => {
    const picked = soundIds.flatMap((soundId) => {
      const sound = soundsById.get(soundId);
      return sound ? [sound] : [];
    });
    return limit ? picked.slice(0, limit) : picked;
  };

  const isSoundLocked = (sound: Expression) =>
    !!currentSpaceId &&
    String(sound.spaceId ?? "") !== currentSpaceId &&
    !canUseExternal;

  const iconColor = theme.typography.colors.secondary;
  const spaceIds = [
    ...new Set(
      sounds.flatMap((sound) => (sound.spaceId ? [String(sound.spaceId)] : [])),
    ),
  ].sort((first, second) =>
    (app.spaces.get(first)?.name ?? "").localeCompare(
      app.spaces.get(second)?.name ?? "",
    ),
  );

  const spaceSection = (spaceId: string): SoundSection => {
    const space = app.spaces.get(spaceId);
    return {
      id: spaceId,
      title: space?.name ?? spaceId,
      icon: space ? <SpaceIcon space={space} size={22} /> : null,
      railIcon: space ? (
        <SpaceIcon space={space} size={RAIL_ICON_SIZE} />
      ) : null,
      sounds: sounds
        .filter((sound) => String(sound.spaceId) === spaceId)
        .sort(byName),
      locked: spaceId !== currentSpaceId && !!currentSpaceId && !canUseExternal,
    };
  };

  const glyphSection = (
    id: string,
    title: string,
    Icon: typeof StarIcon,
    weight: "fill" | "bold",
    soundList: Expression[],
  ): SoundSection => ({
    id,
    title,
    icon: <Icon weight={weight} size={20} color={iconColor} />,
    railIcon: (
      <RailGlyph>
        <Icon weight={weight} size={18} color={iconColor} />
      </RailGlyph>
    ),
    sounds: soundList,
  });

  const sections: SoundSection[] = [
    ...(query
      ? []
      : [
          ...(currentSpace
            ? [
                glyphSection(
                  "top",
                  t("voice.soundboard.topSounds", {
                    space: currentSpace.name,
                  }),
                  TrendUpIcon,
                  "bold",
                  pickSounds(topSoundIds, SHORTLIST_SIZE),
                ),
              ]
            : []),
          glyphSection(
            "favorites",
            t("voice.soundboard.favorites"),
            StarIcon,
            "fill",
            pickSounds(app.settings?.favoriteSounds ?? []),
          ),
          glyphSection(
            "frequent",
            t("voice.soundboard.frequentlyUsed"),
            ClockIcon,
            "fill",
            pickSounds(voice.frequentSoundIds, SHORTLIST_SIZE),
          ),
        ]),
    ...(currentSpaceId && spaceIds.includes(currentSpaceId)
      ? [spaceSection(currentSpaceId)]
      : []),
    {
      id: "@me",
      title: t("voice.soundboard.yourSounds"),
      icon: account ? <UserAvatar user={account} size={22} /> : null,
      railIcon: account ? (
        <UserAvatar user={account} size={RAIL_ICON_SIZE} />
      ) : null,
      sounds: sounds.filter((sound) => !sound.spaceId).sort(byName),
      locked: !!currentSpaceId && !canUseExternal,
    },
    ...spaceIds
      .filter((spaceId) => spaceId !== currentSpaceId)
      .map(spaceSection),
  ].filter((section) => section.sounds.length > 0);

  const jumpTo = (sectionId: string) => {
    const offset = sectionOffsets.current.get(sectionId);
    if (offset !== undefined)
      bodyRef.current?.scrollTo({ y: offset, animated: true });
  };

  const openActions = useCallback(
    (sound: Expression) =>
      push(<SoundActionsPage sound={sound} />, {
        key: `soundboard-sound-${sound.id}`,
        title: sound.name,
      }),
    [push],
  );

  const getNotice = () => {
    if (!canUseSoundboard) return t("voice.soundboard.noPermission");
    if (deafened) return t("voice.soundboard.undeafenToPlay");
    if (spaceMuted) return t("voice.soundboard.spaceMuted");
    return null;
  };
  const notice = getNotice();
  const playDisabled =
    !channel || !canUseSoundboard || deafened || spaceMuted || isPending;
  const volumeLabel = t("voice.soundboard.volume");

  return (
    <SheetPage scrollable={false}>
      <Box gap={4} pt={2} px={4} style={styles.fill}>
        <Box gap={3} style={styles.searchRow}>
          <Box style={styles.fill}>
            <InputDefault
              value={search}
              onChangeText={setSearch}
              placeholder={t("voice.soundboard.search")}
              accessibilityLabel={t("voice.soundboard.search")}
              autoCapitalize="none"
              returnKeyType="search"
              startDecorator={
                <MagnifyingGlassIcon
                  size={16}
                  color={theme.typography.colors.muted}
                />
              }
            />
          </Box>
          <IconButton
            variant={showVolume ? "soft" : "plain"}
            color={showVolume ? "primary" : "neutral"}
            accessibilityLabel={volumeLabel}
            accessibilityState={{ expanded: showVolume }}
            onPress={() => setShowVolume((shown) => !shown)}
          >
            {voice.soundboardVolume <= 0 ? (
              <SpeakerSlashIcon weight="fill" size={20} />
            ) : (
              <SpeakerHighIcon weight="fill" size={20} />
            )}
          </IconButton>
        </Box>
        {showVolume && (
          <Paper
            variant="elevation"
            elevation={3}
            p={3}
            gap={2}
            style={styles.card}
          >
            <Typography level="body-sm" weight={600}>
              {volumeLabel}
            </Typography>
            <Slider
              min={0}
              max={100}
              value={voice.soundboardVolume}
              accessibilityLabel={volumeLabel}
              onChange={(value) =>
                voice.setSoundboardVolume(
                  Array.isArray(value) ? (value[0] ?? 0) : value,
                )
              }
            />
          </Paper>
        )}
        {notice && (
          <Typography level="body-xs" textColor="muted">
            {notice}
          </Typography>
        )}
        <ScrollView
          ref={bodyRef}
          style={styles.fill}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          {!isLoading && sections.length === 0 && (
            <Box py={6} gap={1} style={styles.empty}>
              <Typography level="body-sm" weight={600}>
                {query
                  ? t("voice.soundboard.noResults")
                  : t("voice.soundboard.empty")}
              </Typography>
              {!query && (
                <Typography
                  level="body-xs"
                  textColor="muted"
                  style={styles.centerText}
                >
                  {t("voice.soundboard.emptyHint")}
                </Typography>
              )}
            </Box>
          )}
          {sections.map((section) => {
            const sectionLocked = section.sounds.every((sound) =>
              isSoundLocked(sound),
            );
            return (
              <Box
                key={section.id}
                gap={3}
                pb={6}
                onLayout={(event) =>
                  sectionOffsets.current.set(
                    section.id,
                    event.nativeEvent.layout.y,
                  )
                }
              >
                <Box gap={2.5} px={0.5} style={styles.sectionHeader}>
                  {section.icon}
                  <Typography
                    level="body-md"
                    weight={600}
                    numberOfLines={1}
                    style={styles.sectionTitle}
                  >
                    {section.title}
                  </Typography>
                </Box>
                {sectionLocked && (
                  <Typography level="body-xs" textColor="muted">
                    {t("voice.soundboard.externalLocked")}
                  </Typography>
                )}
                {chunk(section.sounds, TILE_COLUMNS).map((row) => (
                  <Box
                    key={row.map((sound) => sound.id).join("-")}
                    gap={3}
                    style={styles.tileRow}
                  >
                    {row.map((sound) => (
                      <SoundTile
                        key={sound.id}
                        sound={sound}
                        locked={isSoundLocked(sound)}
                        disabled={playDisabled}
                        onPlay={() => playSound(sound.id)}
                        onLongPress={() => openActions(sound)}
                      />
                    ))}
                    {Array.from(
                      { length: TILE_COLUMNS - row.length },
                      (_, index) => (
                        <Box key={index} style={styles.tileSpacer} />
                      ),
                    )}
                  </Box>
                ))}
              </Box>
            );
          })}
        </ScrollView>
        {sections.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={[
              styles.rail,
              {
                borderTopColor: formatColor(theme.typography.colors.primary, {
                  alpha: 10,
                  format: "hexa",
                }),
              },
            ]}
          >
            <Box gap={4} pt={3} pb={1} px={0.5} style={styles.railContent}>
              {sections.map((section) => (
                <Pressable
                  key={section.id}
                  accessibilityRole="button"
                  accessibilityLabel={section.title}
                  onPress={() => jumpTo(section.id)}
                  style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                >
                  {section.railIcon}
                  {section.locked && (
                    <Box
                      style={[
                        styles.railLock,
                        { backgroundColor: theme.colors.background },
                      ]}
                    >
                      <LockSimpleIcon
                        weight="fill"
                        size={10}
                        color={theme.typography.colors.primary}
                      />
                    </Box>
                  )}
                </Pressable>
              ))}
            </Box>
          </ScrollView>
        )}
      </Box>
    </SheetPage>
  );
});

export function useSoundboardPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("chat");

  return useCallback(() => {
    push(<SoundboardPage />, {
      key: "soundboard",
      title: t("voice.soundboard.title"),
      size: "tall",
    });
  }, [push, t]);
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  card: {
    borderRadius: 16,
  },
  rail: {
    flexGrow: 0,
    borderTopWidth: 1,
  },
  railContent: {
    flexDirection: "row",
  },
  railLock: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  railGlyph: {
    width: RAIL_ICON_SIZE,
    height: RAIL_ICON_SIZE,
    borderRadius: RAIL_ICON_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
  },
  centerText: {
    textAlign: "center",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  sectionTitle: {
    flexShrink: 1,
  },
  tileRow: {
    flexDirection: "row",
  },
  tile: {
    flex: 1,
    height: 116,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
  },
  emojiBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  tileContent: {
    alignItems: "center",
    justifyContent: "center",
  },
  tileCorner: {
    position: "absolute",
    top: 12,
    right: 12,
  },
  tileSpacer: {
    flex: 1,
  },
});
