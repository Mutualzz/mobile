import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { AppleMusicAttribution } from "@components/Profile/AppleMusicAttribution";
import {
  ProfileMusicSearchField,
  ProfileMusicSearchResults,
  useProfileMusicSearch,
} from "@components/Profile/ProfileMusicSearch";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import type { APIProfileMusicSearchTrack } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Input, Typography, useTheme } from "@mutualzz/ui-native";
import { getErrorMessage } from "@utils/errors";
import {
  EMPTY_PROFILE_MUSIC_DRAFT,
  isProfileMusicAudioHash,
  type ProfileMusicDraft,
} from "@utils/profileMusic";
import * as DocumentPicker from "expo-document-picker";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { MusicNotesIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const TrackArtwork = ({
  image,
  size,
}: {
  image?: string | null;
  size: number;
}) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.artwork,
        {
          width: size,
          height: size,
          backgroundColor: formatColor(theme.colors.neutral, {
            alpha: 10,
            format: "hexa",
          }),
        },
      ]}
    >
      {image ? (
        <Image
          source={{ uri: image }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
        />
      ) : (
        <MusicNotesIcon
          size={size <= 40 ? 16 : 20}
          color={String(theme.typography.colors.muted)}
        />
      )}
    </View>
  );
};

interface Props {
  value: ProfileMusicDraft;
  onChange: (value: ProfileMusicDraft) => void;
}

export const ProfileMusicPage = observer(({ value, onChange }: Props) => {
  const { t } = useTranslation("common");
  const { t: tSettings } = useTranslation("settings");
  const app = useAppStore();
  const [music, setMusic] = useState(value);
  const [uploading, setUploading] = useState(false);
  const search = useProfileMusicSearch();

  const apply = (patch: Partial<ProfileMusicDraft>) => {
    const next = { ...music, ...patch };
    setMusic(next);
    onChange(next);
  };

  const clearMusic = () => {
    setMusic(EMPTY_PROFILE_MUSIC_DRAFT);
    onChange(EMPTY_PROFILE_MUSIC_DRAFT);
    search.reset();
  };

  const selectTrack = (track: APIProfileMusicSearchTrack) => {
    if (!track.previewUrl) return;
    apply({
      ...EMPTY_PROFILE_MUSIC_DRAFT,
      trackId: track.id,
      trackSource: track.source,
      trackSelection: track,
    });
  };

  const uploadMp3 = async () => {
    if (uploading) return;
    const result = await DocumentPicker.getDocumentAsync({
      type: ["audio/mpeg"],
      copyToCacheDirectory: true,
    });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return;

    const label = tSettings("profile.inspector.assetLabels.profileMusic");
    if (/\.wav$/i.test(asset.name)) {
      app.toasts.error(tSettings("profile.inspector.wavNotSupported"));
      return;
    }

    setUploading(true);
    try {
      const uploaded = await app.profiles.uploadAsset("music", {
        uri: asset.uri,
        type: asset.mimeType ?? "audio/mpeg",
        name: asset.name,
      });
      apply({
        ...EMPTY_PROFILE_MUSIC_DRAFT,
        url: uploaded.hash,
      });
      app.toasts.success(
        tSettings("profile.inspector.assetUploaded", { label }),
      );
    } catch (error) {
      app.toasts.error(
        getErrorMessage(
          error,
          tSettings("profile.inspector.failedUploadAsset", { label }),
        ),
      );
    } finally {
      setUploading(false);
    }
  };

  const selection = music.trackId ? music.trackSelection : null;
  const uploaded = !music.trackId && isProfileMusicAudioHash(music.url);

  return (
    <SheetPage>
      <View style={styles.body}>
        {selection ? (
          <Paper variant="soft" style={styles.selected}>
            <TrackArtwork image={selection.image} size={72} />
            <View style={styles.selectedText}>
              <Typography level="body-sm" weight={600} style={styles.centered}>
                {selection.name}
              </Typography>
              {selection.artists ? (
                <Typography
                  level="body-xs"
                  style={[styles.centered, styles.dimmed]}
                >
                  {selection.artists}
                </Typography>
              ) : null}
              <Typography
                level="body-xs"
                style={[styles.centered, styles.faint]}
              >
                {tSettings("profile.music.preview30s")}
              </Typography>
            </View>
            <AppleMusicAttribution trackUrl={selection.trackUrl} />
            <Button size="sm" color="neutral" fullWidth onPress={clearMusic}>
              {t("remove")}
            </Button>
          </Paper>
        ) : uploaded ? (
          <>
            <View style={styles.uploadedRow}>
              <Typography level="body-sm" style={styles.uploadedLabel}>
                {tSettings("profile.inspector.mp3Uploaded")}
              </Typography>
              <Button size="sm" color="neutral" onPress={clearMusic}>
                {tSettings("profile.remove")}
              </Button>
            </View>
            <SettingsSection title={tSettings("profile.inspector.trackInfo")}>
              <Input
                value={music.title ?? ""}
                onChangeText={(next) => apply({ title: next || null })}
                placeholder={tSettings("profile.inspector.songTitle")}
              />
              <Input
                value={music.authorName ?? ""}
                onChangeText={(next) => apply({ authorName: next || null })}
                placeholder={tSettings("profile.inspector.artists")}
              />
            </SettingsSection>
          </>
        ) : (
          <>
            <ProfileMusicSearchField search={search} />
            <ProfileMusicSearchResults search={search} onSelect={selectTrack} />

            <Input
              value={music.url ?? ""}
              onChangeText={(next) =>
                apply({
                  ...EMPTY_PROFILE_MUSIC_DRAFT,
                  url: next || null,
                })
              }
              placeholder={tSettings(
                "profile.inspector.youtubeOrAppleMusicLink",
              )}
              autoCapitalize="none"
              keyboardType="url"
            />
            <View style={styles.actions}>
              <Button
                size="sm"
                color="neutral"
                disabled={uploading}
                onPress={() => void uploadMp3()}
              >
                {uploading
                  ? tSettings("expressions.uploading")
                  : tSettings("profile.inspector.uploadMp3")}
              </Button>
              {music.url ? (
                <Button size="sm" color="neutral" onPress={clearMusic}>
                  {tSettings("profile.inspector.clear")}
                </Button>
              ) : null}
            </View>
            <Typography level="body-xs" textColor="muted">
              {tSettings("profile.inspector.profileMusicHint")}
            </Typography>
          </>
        )}
      </View>
    </SheetPage>
  );
});

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 10,
  },
  artwork: {
    borderRadius: 8,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  selected: {
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
  },
  selectedText: {
    alignItems: "center",
    gap: 2,
  },
  centered: {
    textAlign: "center",
  },
  dimmed: {
    opacity: 0.7,
  },
  faint: {
    opacity: 0.5,
  },
  uploadedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  uploadedLabel: {
    flex: 1,
    opacity: 0.8,
  },
  results: {
    gap: 4,
    padding: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 4,
  },
  result: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 6,
    borderRadius: 8,
  },
  resultText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
});
