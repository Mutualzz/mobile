import type { ProfileMobileWidget } from "@components/Profile/widgets/profileWidgetModel";
import { DateTimeField } from "@components/DateTimeField";
import { IconButton } from "@components/IconButton";
import dayjs from "dayjs";
import { ProfileMarkdownField } from "@components/Profile/shared/ProfileMarkdownField";
import {
  getProfileImageFocus,
  ProfileBlockCroppedImage,
  type ProfileImageFocus,
} from "@components/Profile/shared/ProfileBlockImage";
import {
  getWidgetTileHeight,
  getWidgetTileWidth,
} from "@components/Profile/widgets/profileWidget.constants";
import { ImageFocusField } from "./ImageFocusField";
import { ProfileBlockLoopingVideo } from "@components/Profile/shared/ProfileBlockLoopingVideo";
import { ProfileStickerWidgetView } from "@components/Profile/widgets/blocks/ProfileStickerWidgetView";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  getEmbedKindForUrl,
  getIframeEmbedUrl,
} from "@components/Profile/widgets/blocks/profileEmbed.utils";
import {
  PROFILE_EMBED_IFRAME_KINDS,
  PROFILE_GALLERY_LAYOUTS,
  PROFILE_GALLERY_MAX_IMAGES,
  type APIMobileProfileBlock,
  type MobileProfileEmbedBlock,
  type MobileProfileGalleryBlock,
  type MobileProfileStickerBlock,
  type ProfileBlockSize,
  type ProfileImageCrop,
  type ProfileLinkItem,
  type ProfileVisibility,
} from "@mutualzz/types";
import {
  isProfileImageCdnHash,
  isProfileImageVideoUrl,
  resolveProfileImageBlockUrl,
} from "@mutualzz/ui-core";
import { Box, Input, Slider, Typography } from "@mutualzz/ui-native";
import type { UserProfile } from "@stores/objects/UserProfile";
import { useScaledProfilePreviewHeight } from "@utils/accessibilityLayout";
import {
  canAdjustProfileImageCrop,
  pickProfileImageForUpload,
  recropProfileImageFromUrl,
} from "@utils/profileImagePicker";
import * as DocumentPicker from "expo-document-picker";
import { makeAutoObservable, observable } from "mobx";
import { observer } from "mobx-react-lite";
import {
  ArrowCounterClockwiseIcon,
  CropIcon,
  EyeIcon,
  EyeSlashIcon,
  GifIcon,
  MagnifyingGlassIcon,
  PaintBrushIcon,
  PlusIcon,
  StickerIcon,
  TrashIcon,
  UploadSimpleIcon,
  XIcon,
} from "phosphor-react-native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import ImagePicker from "react-native-image-crop-picker";
import Sortable from "react-native-sortables";
import { SvgXml } from "react-native-svg";
import { Image } from "expo-image";
import { ChipGroup, FieldBody } from "./widgetEditFields";
import { getSpotifyTrackId } from "@mutualzz/validators";
import { WidgetStyleRow } from "./WidgetStylePage";
import {
  WidgetDrawModal,
  useWidgetGifPage,
  useWidgetMusicSearchPage,
  useWidgetStickerPage,
} from "./WidgetPickerPages";

const DEFAULT_BLOCK_BACKGROUND = "#1a1a2e";
const MAX_LINKS = 8;

export class WidgetEditSession {
  block: APIMobileProfileBlock;

  constructor(
    block: APIMobileProfileBlock,
    private readonly onUpdate: (
      blockId: string,
      patch: Record<string, unknown>,
    ) => void,
    readonly onDelete: (blockId: string) => void,
  ) {
    this.block = block;
    makeAutoObservable<WidgetEditSession, "onUpdate">(this, {
      block: observable.ref,
      onUpdate: false,
      onDelete: false,
    });
  }

  update(patch: Record<string, unknown>) {
    this.block = { ...this.block, ...patch } as APIMobileProfileBlock;
    this.onUpdate(this.block.id, patch);
  }
}

export type UpdateBlock = (patch: Record<string, unknown>) => void;

const ContentCards = observer(
  ({
    session,
    profile,
  }: {
    session: WidgetEditSession;
    profile: UserProfile;
  }) => {
    const { t } = useTranslation("settings");
    const block = session.block;
    const update: UpdateBlock = (patch) => session.update(patch);

    switch (block.type) {
      case "header":
        return (
          <SheetSection label={t("profile.inspector.bannerCropPosition")}>
            <FieldBody>
              <Typography level="body-xs" textColor="muted">
                {t("profile.inspector.headerWidgetHint")}
              </Typography>
              <Typography level="body-xs">
                {t("profile.inspector.cropPosition", {
                  percent: Math.round(block.bannerFocusY ?? 50),
                })}
              </Typography>
              <Slider
                min={0}
                max={100}
                step={1}
                value={block.bannerFocusY ?? 50}
                onChange={(value) => update({ bannerFocusY: value })}
              />
            </FieldBody>
          </SheetSection>
        );
      case "text":
        return (
          <SheetSection label={t("profile.blocks.text")}>
            <FieldBody>
              <ProfileMarkdownField
                value={block.content}
                onChange={(content) => update({ content })}
                placeholder={t("profile.inspector.writeSomething")}
                maxLength={2000}
                minHeight={100}
              />
            </FieldBody>
          </SheetSection>
        );
      case "image":
        return (
          <ImageCards
            src={block.src}
            objectFit={block.objectFit}
            crop={block.crop}
            focus={getProfileImageFocus(block)}
            size={block.size}
            profile={profile}
            update={update}
          />
        );
      case "sticker":
        return <StickerCards block={block} update={update} />;
      case "music":
        return <MusicCards block={block} update={update} />;
      case "links":
        return <LinksCard links={block.links} update={update} />;
      case "activity":
        return (
          <SheetSection label={t("profile.blocks.activity")}>
            <SheetRow
              label={t("profile.blocks.showCustomStatus")}
              switchValue={block.showCustomStatus ?? true}
              onPress={() =>
                update({
                  showCustomStatus: !(block.showCustomStatus ?? true),
                })
              }
            />
            <SheetRow
              label={t("profile.inspector.activityTypes.playing")}
              switchValue={block.showPlaying !== false}
              onPress={() =>
                update({
                  showPlaying: block.showPlaying === false ? undefined : false,
                })
              }
            />
            <SheetRow
              label={t("profile.inspector.activityTypes.listening")}
              switchValue={block.showListening !== false}
              onPress={() =>
                update({
                  showListening:
                    block.showListening === false ? undefined : false,
                })
              }
            />
          </SheetSection>
        );
      case "nowPlaying":
        return (
          <SheetSection label={t("profile.blocks.nowPlaying")}>
            <SheetRow
              label={t("profile.inspector.nowPlayingHideWhenIdle")}
              description={t("profile.inspector.nowPlayingHint")}
              switchValue={!!block.hideWhenIdle}
              onPress={() =>
                update({ hideWhenIdle: block.hideWhenIdle ? undefined : true })
              }
            />
          </SheetSection>
        );
      case "connections":
        return (
          <SheetSection label={t("profile.blocks.connections")}>
            <FieldBody>
              <Typography level="body-xs" textColor="muted">
                {t("profile.inspector.connectionsHint")}
              </Typography>
            </FieldBody>
          </SheetSection>
        );
      case "roles":
        return (
          <SheetSection label={t("profile.blocks.roles")}>
            <FieldBody>
              <Typography level="body-xs">
                {t("profile.inspector.maxRolesShown", {
                  value: block.maxRoles ?? 6,
                })}
              </Typography>
              <Slider
                min={1}
                max={12}
                step={1}
                value={block.maxRoles ?? 6}
                onChange={(value) => update({ maxRoles: value })}
              />
            </FieldBody>
          </SheetSection>
        );
      case "mutual":
        return (
          <SheetSection label={t("profile.blocks.mutual")}>
            <FieldBody>
              <ChipGroup
                options={[
                  {
                    value: "spaces" as const,
                    label: t("profile.blocks.mutualSpaces"),
                  },
                  {
                    value: "friends" as const,
                    label: t("profile.blocks.friendsStatus"),
                  },
                ]}
                value={block.mode}
                onChange={(mode) => update({ mode })}
              />
              <Typography level="body-xs">
                {t("profile.inspector.maxItemsShown", {
                  value: block.maxItems ?? 6,
                })}
              </Typography>
              <Slider
                min={1}
                max={12}
                step={1}
                value={block.maxItems ?? 6}
                onChange={(value) => update({ maxItems: value })}
              />
            </FieldBody>
          </SheetSection>
        );
      case "embed":
        return <EmbedCards block={block} update={update} />;
      case "gallery":
        return <GalleryCards session={session} profile={profile} />;
      case "countdown": {
        const target = dayjs(block.targetAt);
        const targetDate = target.isValid() ? target.toDate() : new Date();
        return (
          <>
            <SheetSection label={t("profile.inspector.countdown.title")}>
              <FieldBody>
                <Input
                  value={block.title ?? ""}
                  maxLength={80}
                  placeholder={t("profile.blocks.countdown")}
                  onChangeText={(title) => update({ title: title || null })}
                />
              </FieldBody>
            </SheetSection>
            <SheetSection label={t("profile.inspector.countdown.date")}>
              <FieldBody>
                <DateTimeField
                  value={targetDate}
                  text={targetDate.toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                  onChange={(date) => update({ targetAt: date.toISOString() })}
                />
                <Typography level="body-xs" textColor="muted">
                  {t("profile.inspector.countdown.dateHint")}
                </Typography>
              </FieldBody>
            </SheetSection>
          </>
        );
      }
      case "divider":
        return (
          <SheetSection label={t("profile.blocks.divider")}>
            <FieldBody>
              <ChipGroup
                options={[
                  {
                    value: "line" as const,
                    label: t("profile.blocks.dividerLine"),
                  },
                  {
                    value: "dotted" as const,
                    label: t("profile.blocks.dividerDotted"),
                  },
                  {
                    value: "space" as const,
                    label: t("profile.blocks.dividerSpacer"),
                  },
                ]}
                value={block.style ?? "line"}
                onChange={(style) => update({ style })}
              />
            </FieldBody>
          </SheetSection>
        );
      case "quote":
        return (
          <>
            <SheetSection label={t("profile.blocks.quote")}>
              <FieldBody>
                <ProfileMarkdownField
                  value={block.content}
                  onChange={(content) => update({ content })}
                  placeholder={t("profile.widgets.defaults.quoteContent")}
                  maxLength={1000}
                  minHeight={100}
                />
              </FieldBody>
            </SheetSection>
            <SheetSection label={t("profile.inspector.style")}>
              <FieldBody>
                <ChipGroup
                  options={[
                    {
                      value: "default" as const,
                      label: t("profile.blocks.quoteDefault"),
                    },
                    {
                      value: "accent" as const,
                      label: t("profile.blocks.quoteAccent"),
                    },
                    {
                      value: "warning" as const,
                      label: t("profile.blocks.quoteWarning"),
                    },
                  ]}
                  value={block.variant ?? "default"}
                  onChange={(variant) => update({ variant })}
                />
                <Input
                  value={block.attribution ?? ""}
                  onChangeText={(attribution) => update({ attribution })}
                  placeholder={t("profile.inspector.attributionOptional")}
                />
              </FieldBody>
            </SheetSection>
          </>
        );
      case "draw":
        return <DrawCard block={block} update={update} />;
      default:
        return null;
    }
  },
);

function DrawCard({
  block,
  update,
}: {
  block: Extract<APIMobileProfileBlock, { type: "draw" }>;
  update: UpdateBlock;
}) {
  const { t } = useTranslation("settings");
  const [drawing, setDrawing] = useState(false);
  const drawPreviewHeight = useScaledProfilePreviewHeight(160);

  return (
    <>
      <SheetSection label={t("profile.blocks.draw")}>
        <FieldBody>
          {block.svgData ? (
            <Box
              style={[
                styles.drawPreview,
                {
                  height: drawPreviewHeight,
                  backgroundColor:
                    block.backgroundColor ?? DEFAULT_BLOCK_BACKGROUND,
                },
              ]}
            >
              <SvgXml xml={block.svgData} width="100%" height="100%" />
            </Box>
          ) : (
            <Typography level="body-sm" textColor="muted">
              {t("profile.inspector.noDrawingYet")}
            </Typography>
          )}
        </FieldBody>
        <SheetRow
          label={
            block.svgData
              ? t("profile.inspector.editDrawing")
              : t("profile.inspector.openDrawingEditor")
          }
          icon={PaintBrushIcon}
          caret
          onPress={() => setDrawing(true)}
        />
      </SheetSection>
      <WidgetDrawModal
        block={block}
        visible={drawing}
        onClose={() => setDrawing(false)}
        onSave={update}
      />
    </>
  );
}

function StickerCards({
  block,
  update,
}: {
  block: MobileProfileStickerBlock;
  update: UpdateBlock;
}) {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const openStickers = useWidgetStickerPage();
  const stickerPreviewHeight = useScaledProfilePreviewHeight(140);

  return (
    <>
      <SheetSection label={t("profile.preview")}>
        <FieldBody>
          <View style={{ width: "100%", height: stickerPreviewHeight }}>
            <ProfileStickerWidgetView block={block} />
          </View>
        </FieldBody>
      </SheetSection>
      <SheetSection label={t("profile.blocks.sticker")}>
        <SheetRow
          label={
            block.expressionId
              ? t("profile.inspector.changeSticker")
              : t("profile.inspector.chooseSticker")
          }
          icon={StickerIcon}
          caret
          onPress={() =>
            openStickers((sticker) => update({ expressionId: sticker.id }))
          }
        />
        {block.expressionId ? (
          <SheetRow
            label={tChat("composer.removeSticker")}
            icon={XIcon}
            onPress={() => update({ expressionId: "" })}
          />
        ) : null}
      </SheetSection>
    </>
  );
}

const RESET_IMAGE_FOCUS = {
  focusX: undefined,
  focusY: undefined,
  zoom: undefined,
};

const FOCUS_PREVIEW_INSET = 32;

function ImageCards({
  src,
  objectFit,
  crop,
  focus,
  size,
  profile,
  update,
}: {
  src: string;
  objectFit?: "cover" | "contain";
  crop?: ProfileImageCrop | null;
  focus: ProfileImageFocus;
  size: ProfileBlockSize;
  profile: UserProfile;
  update: UpdateBlock;
}) {
  const { width: windowWidth } = useWindowDimensions();
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const openGifs = useWidgetGifPage();
  const [uploading, setUploading] = useState(false);
  const [recropping, setRecropping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const imagePreviewHeight = useScaledProfilePreviewHeight(140);
  const canAdjustCrop = canAdjustProfileImageCrop(src);

  const previewUrl = src
    ? resolveProfileImageBlockUrl(src, (hash, animated) =>
        profile.constructBlockImageUrl(hash, undefined, undefined, animated),
      )
    : null;
  const previewIsVideo = previewUrl
    ? isProfileImageVideoUrl(previewUrl)
    : false;

  const uploadImage = async () => {
    if (uploading) return;

    try {
      const image = await pickProfileImageForUpload();
      if (!image) return;

      setUploading(true);
      setError(null);
      try {
        const result = await app.profiles.uploadAsset("image", {
          uri: image.path,
          type: image.mime,
          name: image.name,
        });
        update({ src: result.hash, crop: null, ...RESET_IMAGE_FOCUS });
      } catch (uploadError) {
        setError(
          uploadError instanceof Error
            ? uploadError.message
            : t("profile.inspector.failedUploadAsset", {
                label: t("profile.inspector.assetLabels.image"),
              }),
        );
      } finally {
        setUploading(false);
        void ImagePicker.clean();
      }
    } catch (pickError) {
      setError(
        pickError instanceof Error
          ? pickError.message
          : t("profile.inspector.failedPickImage"),
      );
    }
  };

  const adjustCrop = async () => {
    if (recropping || !canAdjustCrop) return;

    const sourceUrl = profile.constructBlockImageSourceUrl(src);
    if (!sourceUrl) {
      setError(t("profile.inspector.cannotRecrop"));
      return;
    }

    try {
      setRecropping(true);
      setError(null);
      const nextCrop = await recropProfileImageFromUrl(sourceUrl);
      if (nextCrop) update({ crop: nextCrop });
    } catch (cropError) {
      setError(
        cropError instanceof Error
          ? cropError.message
          : t("profile.inspector.failedAdjustCrop"),
      );
    } finally {
      setRecropping(false);
    }
  };

  const previewStyle = {
    width: "100%" as const,
    height: imagePreviewHeight,
    borderRadius: 8,
  };
  const showFocusField =
    !!previewUrl &&
    !previewIsVideo &&
    !canAdjustCrop &&
    objectFit !== "contain";
  const focusAspectRatio =
    getWidgetTileWidth(size, windowWidth - FOCUS_PREVIEW_INSET) /
    getWidgetTileHeight("image", size);

  return (
    <>
      {previewUrl && showFocusField ? (
        <ImageFocusField
          uri={previewUrl}
          assetHash={isProfileImageCdnHash(src) ? src : null}
          focus={focus}
          aspectRatio={focusAspectRatio}
          onChange={update}
        />
      ) : previewUrl ? (
        <SheetSection label={t("profile.preview")}>
          <FieldBody>
            {previewIsVideo ? (
              <ProfileBlockLoopingVideo
                uri={previewUrl}
                contentFit={objectFit === "contain" ? "contain" : "cover"}
                style={previewStyle}
              />
            ) : (
              <ProfileBlockCroppedImage
                uri={previewUrl}
                assetHash={isProfileImageCdnHash(src) ? src : null}
                crop={crop}
                containerStyle={previewStyle}
                resizeMode={objectFit === "contain" ? "contain" : "cover"}
              />
            )}
          </FieldBody>
        </SheetSection>
      ) : null}

      <SheetSection label={t("profile.blocks.image")}>
        <SheetRow
          label={
            uploading
              ? t("expressions.uploading")
              : t("profile.inspector.uploadImage")
          }
          icon={UploadSimpleIcon}
          disabled={uploading}
          onPress={() => void uploadImage()}
        />
        <SheetRow
          label={t("profile.inspector.chooseGif")}
          icon={GifIcon}
          caret
          onPress={() =>
            openGifs((gifSrc) =>
              update({ src: gifSrc, crop: null, ...RESET_IMAGE_FOCUS }),
            )
          }
        />
        {canAdjustCrop ? (
          <SheetRow
            label={
              recropping
                ? t("profile.inspector.openingCropper")
                : t("profile.inspector.adjustCrop")
            }
            icon={CropIcon}
            disabled={recropping || uploading}
            onPress={() => void adjustCrop()}
          />
        ) : null}
        {crop && canAdjustCrop ? (
          <SheetRow
            label={t("profile.editor.resetCrop")}
            icon={ArrowCounterClockwiseIcon}
            onPress={() => update({ crop: null })}
          />
        ) : null}
        <FieldBody>
          <Input
            value={src}
            onChangeText={(next) =>
              update({ src: next, crop: null, ...RESET_IMAGE_FOCUS })
            }
            placeholder={t("profile.inspector.pasteImageUrl")}
            autoCapitalize="none"
          />
          {error ? (
            <Typography level="body-xs" color="danger">
              {error}
            </Typography>
          ) : null}
        </FieldBody>
      </SheetSection>

      <SheetSection label={t("profile.inspector.display")}>
        <FieldBody>
          <ChipGroup
            options={[
              { value: "cover" as const, label: t("profile.inspector.cover") },
              {
                value: "contain" as const,
                label: t("profile.inspector.contain"),
              },
            ]}
            value={objectFit ?? "cover"}
            onChange={(next) => update({ objectFit: next })}
          />
          {canAdjustCrop ? (
            <Typography level="body-xs" textColor="muted">
              {t("profile.inspector.cropHint")}
            </Typography>
          ) : null}
        </FieldBody>
      </SheetSection>
    </>
  );
}

function MusicCards({
  block,
  update,
}: {
  block: Extract<APIMobileProfileBlock, { type: "music" }>;
  update: UpdateBlock;
}) {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const openMusicSearch = useWidgetMusicSearchPage();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uploadMp3 = async () => {
    if (uploading) return;

    const result = await DocumentPicker.getDocumentAsync({
      type: "audio/mpeg",
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;

    const file = result.assets[0];
    setUploading(true);
    setError(null);
    try {
      const uploaded = await app.profiles.uploadAsset("music", {
        uri: file.uri,
        type: file.mimeType ?? "audio/mpeg",
        name: file.name ?? "song.mp3",
      });
      update({
        audioHash: uploaded.hash,
        track: null,
        youtubeUrl: null,
        spotifyUrl: null,
        previewUrl: null,
        trackUrl: null,
      });
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : t("profile.inspector.failedUploadAsset", {
              label: t("profile.inspector.assetLabels.music"),
            }),
      );
    } finally {
      setUploading(false);
    }
  };

  const currentLabel = block.audioHash
    ? (block.title ?? t("profile.inspector.uploadedSong"))
    : block.track
      ? `${block.track.name} — ${block.track.artists}`
      : block.spotifyUrl && !block.youtubeUrl
        ? t("profile.inspector.spotifyLinked")
        : block.title || block.artists
          ? [block.title, block.artists].filter(Boolean).join(" — ")
          : t("profile.inspector.noSongSelected");

  return (
    <>
      <SheetSection label={t("profile.inspector.trackInfo")}>
        <SheetRow label={currentLabel} />
      </SheetSection>

      <SheetSection label={t("profile.blocks.music")}>
        <SheetRow
          label={t("profile.editor.searchForSong")}
          icon={MagnifyingGlassIcon}
          caret
          onPress={() =>
            openMusicSearch((track) =>
              update({
                track,
                previewUrl: track.previewUrl ?? null,
                trackUrl: track.trackUrl ?? null,
                audioHash: null,
                spotifyUrl: null,
                title: null,
                artists: null,
                image: null,
              }),
            )
          }
        />
        <SheetRow
          label={
            uploading
              ? t("expressions.uploading")
              : t("profile.inspector.uploadMp3")
          }
          icon={UploadSimpleIcon}
          disabled={uploading}
          onPress={() => void uploadMp3()}
        />
        {error ? (
          <FieldBody>
            <Typography level="body-xs" color="danger">
              {error}
            </Typography>
          </FieldBody>
        ) : null}
      </SheetSection>

      <SheetSection label={t("profile.inspector.youtubeLink")}>
        <FieldBody>
          <Input
            value={block.youtubeUrl ?? ""}
            onChangeText={(youtubeUrl) => update({ youtubeUrl })}
            placeholder={t("profile.editor.urlPlaceholder")}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
        </FieldBody>
      </SheetSection>

      <SheetSection label={t("profile.inspector.spotifyLink")}>
        <SpotifyLinkField
          spotifyUrl={block.spotifyUrl ?? null}
          onChange={(spotifyUrl) =>
            update(
              spotifyUrl
                ? {
                    spotifyUrl,
                    track: null,
                    audioHash: null,
                    youtubeUrl: null,
                    previewUrl: null,
                    trackUrl: null,
                  }
                : { spotifyUrl: null },
            )
          }
        />
      </SheetSection>
    </>
  );
}

function SpotifyLinkField({
  spotifyUrl,
  onChange,
}: {
  spotifyUrl: string | null;
  onChange: (spotifyUrl: string | null) => void;
}) {
  const { t } = useTranslation("settings");
  const [value, setValue] = useState(spotifyUrl ?? "");
  const trimmed = value.trim();
  const invalid = trimmed.length > 0 && !getSpotifyTrackId(trimmed);

  return (
    <FieldBody>
      <Input
        value={value}
        onChangeText={(nextValue) => {
          setValue(nextValue);
          const trackId = getSpotifyTrackId(nextValue);
          if (trackId) onChange(`https://open.spotify.com/track/${trackId}`);
          else if (!nextValue.trim()) onChange(null);
        }}
        placeholder={t("profile.editor.urlPlaceholder")}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      {invalid ? (
        <Typography level="body-xs" color="danger">
          {t("profile.inspector.spotifyLinkInvalid")}
        </Typography>
      ) : null}
    </FieldBody>
  );
}

function EmbedCards({
  block,
  update,
}: {
  block: MobileProfileEmbedBlock;
  update: UpdateBlock;
}) {
  const { t } = useTranslation("settings");
  const url = block.url ?? "";
  const showMismatch =
    url.trim().length > 0 && !getIframeEmbedUrl(block.kind, url);

  return (
    <>
      <SheetSection label={t("profile.inspector.embed.kind")}>
        <FieldBody>
          <ChipGroup
            options={PROFILE_EMBED_IFRAME_KINDS.map((kind) => ({
              value: kind,
              label: t(`profile.embed.kinds.${kind}`),
            }))}
            value={block.kind}
            onChange={(kind) => update({ kind })}
          />
        </FieldBody>
      </SheetSection>
      <SheetSection label={t("profile.inspector.embed.url")}>
        <FieldBody>
          <Input
            value={url}
            placeholder="https://"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            onChangeText={(nextUrl) => {
              const detectedKind = getEmbedKindForUrl(nextUrl.trim());
              update({
                url: nextUrl || null,
                ...(detectedKind ? { kind: detectedKind } : {}),
              });
            }}
          />
          {showMismatch ? (
            <Typography level="body-xs" color="danger">
              {t("profile.inspector.embed.mismatch", {
                kind: t(`profile.embed.kinds.${block.kind}`),
              })}
            </Typography>
          ) : null}
          <Typography level="body-xs" textColor="muted">
            {t("profile.inspector.embed.urlHint")}
          </Typography>
        </FieldBody>
      </SheetSection>
    </>
  );
}

const isHttpsUrl = (value: string) => {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

interface GalleryThumbnailItem {
  key: string;
  src: string;
}

const GalleryCards = observer(
  ({
    session,
    profile,
  }: {
    session: WidgetEditSession;
    profile: UserProfile;
  }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const openGifs = useWidgetGifPage();
    const [uploading, setUploading] = useState(false);
    const [urlDraft, setUrlDraft] = useState("");
    const [error, setError] = useState<string | null>(null);
    const block = session.block as MobileProfileGalleryBlock;
    const images = block.images ?? [];
    const isFull = images.length >= PROFILE_GALLERY_MAX_IMAGES;

    const currentImages = () =>
      (session.block as MobileProfileGalleryBlock).images ?? [];

    const appendImage = (src: string) => {
      const latest = currentImages();
      if (latest.length >= PROFILE_GALLERY_MAX_IMAGES) return;
      session.update({ images: [...latest, { src }] });
    };

    const removeImage = (index: number) =>
      session.update({
        images: currentImages().filter(
          (_galleryImage, imageIndex) => imageIndex !== index,
        ),
      });

    const uploadImage = async () => {
      if (uploading || isFull) return;
      try {
        const picked = await pickProfileImageForUpload();
        if (!picked) return;
        setUploading(true);
        setError(null);
        try {
          const result = await app.profiles.uploadAsset("image", {
            uri: picked.path,
            type: picked.mime,
            name: picked.name,
          });
          appendImage(result.hash);
        } catch (uploadError) {
          setError(
            uploadError instanceof Error
              ? uploadError.message
              : t("profile.inspector.failedUploadAsset", {
                  label: t("profile.inspector.assetLabels.image"),
                }),
          );
        } finally {
          setUploading(false);
          void ImagePicker.clean();
        }
      } catch (pickError) {
        setError(
          pickError instanceof Error
            ? pickError.message
            : t("profile.inspector.failedPickImage"),
        );
      }
    };

    const addUrl = () => {
      const url = urlDraft.trim();
      if (!isHttpsUrl(url)) return;
      appendImage(url);
      setUrlDraft("");
    };

    const thumbnails: GalleryThumbnailItem[] = images.map((image, index) => ({
      key: `${index}:${image.src}`,
      src: image.src,
    }));

    return (
      <>
        <SheetSection label={t("profile.inspector.gallery.layout")}>
          <FieldBody>
            <ChipGroup
              options={PROFILE_GALLERY_LAYOUTS.map((layout) => ({
                value: layout,
                label: t(`profile.inspector.gallery.layouts.${layout}`),
              }))}
              value={block.layout ?? "grid"}
              onChange={(layout) => session.update({ layout })}
            />
          </FieldBody>
        </SheetSection>

        <SheetSection label={t("profile.inspector.gallery.images")}>
          {thumbnails.length > 0 ? (
            <FieldBody>
              <Sortable.Grid
                columns={4}
                rowGap={8}
                columnGap={8}
                data={thumbnails}
                keyExtractor={(item) => item.key}
                activeItemScale={1.06}
                onDragEnd={({ data }) =>
                  session.update({
                    images: data.map((item) => ({ src: item.src })),
                  })
                }
                renderItem={({ item, index }) => (
                  <GalleryThumbnail
                    src={item.src}
                    profile={profile}
                    removeLabel={t("profile.inspector.gallery.remove")}
                    onRemove={() => removeImage(index)}
                  />
                )}
              />
              {thumbnails.length > 1 ? (
                <Typography level="body-xs" textColor="muted">
                  {t("profile.inspector.gallery.reorderHint")}
                </Typography>
              ) : null}
            </FieldBody>
          ) : null}
          <SheetRow
            label={
              uploading
                ? t("expressions.uploading")
                : t("profile.inspector.gallery.upload")
            }
            icon={UploadSimpleIcon}
            disabled={uploading || isFull}
            onPress={() => void uploadImage()}
          />
          <SheetRow
            label={t("profile.inspector.chooseGif")}
            icon={GifIcon}
            caret
            disabled={isFull}
            onPress={() => openGifs((gifSrc) => appendImage(gifSrc))}
          />
          <FieldBody>
            {isFull ? (
              <Typography level="body-xs" textColor="muted">
                {t("profile.inspector.gallery.full")}
              </Typography>
            ) : (
              <Box style={styles.linkRow}>
                <Box style={styles.linkInputs}>
                  <Input
                    value={urlDraft}
                    onChangeText={setUrlDraft}
                    placeholder={t("profile.inspector.gallery.urlPlaceholder")}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    onSubmitEditing={addUrl}
                  />
                </Box>
                <IconButton
                  padding={8}
                  disabled={!isHttpsUrl(urlDraft.trim())}
                  accessibilityLabel={t("profile.inspector.gallery.addUrl")}
                  onPress={addUrl}
                >
                  <PlusIcon size={18} />
                </IconButton>
              </Box>
            )}
            {error ? (
              <Typography level="body-xs" color="danger">
                {error}
              </Typography>
            ) : null}
          </FieldBody>
        </SheetSection>
      </>
    );
  },
);

function GalleryThumbnail({
  src,
  profile,
  removeLabel,
  onRemove,
}: {
  src: string;
  profile: UserProfile;
  removeLabel: string;
  onRemove: () => void;
}) {
  const previewUrl = resolveProfileImageBlockUrl(src, (hash, animated) =>
    profile.constructBlockImageUrl(hash, undefined, 128, animated),
  );

  return (
    <View style={styles.galleryThumbnail}>
      {previewUrl ? (
        isProfileImageVideoUrl(previewUrl) ? (
          <ProfileBlockLoopingVideo
            uri={previewUrl}
            style={styles.galleryThumbnailMedia}
          />
        ) : (
          <Image
            source={{ uri: previewUrl }}
            style={styles.galleryThumbnailMedia}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        )
      ) : null}
      <Sortable.Touchable
        onTap={onRemove}
        accessible
        accessibilityRole="button"
        accessibilityLabel={removeLabel}
        accessibilityActions={[{ name: "activate" }]}
        onAccessibilityAction={onRemove}
        style={styles.galleryRemove}
      >
        <XIcon size={12} color="#fff" weight="bold" />
      </Sortable.Touchable>
    </View>
  );
}

function LinksCard({
  links,
  update,
}: {
  links: ProfileLinkItem[];
  update: UpdateBlock;
}) {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const rows = links.length > 0 ? links : [{ label: "", url: "" }];

  const setLink = (index: number, patch: Partial<ProfileLinkItem>) =>
    update({
      links: rows.map((link, linkIndex) =>
        linkIndex === index ? { ...link, ...patch } : link,
      ),
    });

  const removeLink = (index: number) => {
    const next = rows.filter((_, linkIndex) => linkIndex !== index);
    update({ links: next.length > 0 ? next : [{ label: "", url: "" }] });
  };

  return (
    <SheetSection label={t("profile.blocks.links")}>
      <FieldBody>
        {rows.map((link, index) => (
          <Box key={index} style={styles.linkRow}>
            <Box style={styles.linkInputs}>
              <Input
                value={link.label}
                onChangeText={(label) => setLink(index, { label })}
                placeholder={t("profile.inspector.linkLabel")}
              />
              <Input
                value={link.url}
                onChangeText={(url) => setLink(index, { url })}
                placeholder={t("profile.editor.urlPlaceholder")}
                autoCapitalize="none"
              />
            </Box>
            <IconButton
              variant="plain"
              color="danger"
              accessibilityLabel={tCommon("remove")}
              onPress={() => removeLink(index)}
            >
              <TrashIcon size={16} />
            </IconButton>
          </Box>
        ))}
      </FieldBody>
      {rows.length < MAX_LINKS ? (
        <SheetRow
          label={t("profile.editor.addLink")}
          icon={PlusIcon}
          onPress={() => update({ links: [...rows, { label: "", url: "" }] })}
        />
      ) : null}
    </SheetSection>
  );
}

function WidgetVisibilityCard({
  block,
  update,
}: {
  block: APIMobileProfileBlock;
  update: UpdateBlock;
}) {
  const { t } = useTranslation("settings");

  return (
    <SheetSection label={t("profile.inspector.visibility.title")}>
      <FieldBody>
        <ChipGroup
          options={PROFILE_VISIBILITY_OPTIONS.map((visibility) => ({
            value: visibility,
            label: t(`profile.inspector.visibility.${visibility}`),
          }))}
          value={block.visibility ?? "everyone"}
          onChange={(visibility) =>
            update({
              visibility: visibility === "everyone" ? undefined : visibility,
            })
          }
        />
        <Typography level="body-xs" textColor="muted">
          {t("profile.inspector.visibility.widgetHint")}
        </Typography>
      </FieldBody>
    </SheetSection>
  );
}

const PROFILE_VISIBILITY_OPTIONS: ProfileVisibility[] = [
  "everyone",
  "friends",
  "nobody",
];

const WidgetEditPage = observer(
  ({
    session,
    profile,
  }: {
    session: WidgetEditSession;
    profile: UserProfile;
  }) => {
    const { t } = useTranslation("settings");
    const page = useSheetPage();
    const block = session.block;
    const update: UpdateBlock = (patch) => session.update(patch);
    const mobileHidden =
      (block as ProfileMobileWidget).mobileHidden === true;

    const deleteWidget = () => {
      session.onDelete(block.id);
      void page.close();
    };

    return (
      <SheetPage>
        <SheetSections>
          <ContentCards session={session} profile={profile} />
          <WidgetVisibilityCard block={block} update={update} />
          <SheetSection>
            <WidgetStyleRow session={session} profile={profile} />
          </SheetSection>
          <SheetSection>
            <SheetRow
              label={
                mobileHidden
                  ? t("profile.editor.showOnMobile")
                  : t("profile.editor.hideOnMobile")
              }
              icon={mobileHidden ? EyeIcon : EyeSlashIcon}
              onPress={() => update({ mobileHidden: !mobileHidden })}
            />
            <SheetRow
              label={t("profile.editor.deleteWidget")}
              icon={TrashIcon}
              danger
              onPress={deleteWidget}
            />
          </SheetSection>
        </SheetSections>
      </SheetPage>
    );
  },
);

export function useWidgetEditSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("settings");

  return useCallback(
    (
      block: APIMobileProfileBlock,
      profile: UserProfile,
      handlers: {
        onUpdate: (blockId: string, patch: Record<string, unknown>) => void;
        onDelete: (blockId: string) => void;
      },
    ) => {
      const session = new WidgetEditSession(
        block,
        handlers.onUpdate,
        handlers.onDelete,
      );
      show(<WidgetEditPage session={session} profile={profile} />, {
        key: `widget-edit-${block.id}`,
        title: t("profile.inspector.editWidget"),
        subtitle: t(`profile.blocks.${block.type}`),
        size: "tall",
      });
    },
    [show, t],
  );
}

const styles = StyleSheet.create({
  drawPreview: {
    width: "100%",
    borderRadius: 8,
    overflow: "hidden",
  },
  galleryThumbnail: {
    aspectRatio: 1,
    borderRadius: 6,
    overflow: "hidden",
    backgroundColor: "rgba(0, 0, 0, 0.2)",
  },
  galleryThumbnailMedia: {
    width: "100%",
    height: "100%",
  },
  galleryRemove: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  linkRow: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
  },
  linkInputs: {
    flex: 1,
    gap: 6,
  },
});
