import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { Button } from "@components/Button";
import {
  ExpressionEmojiField,
  type ExpressionEmojiValue,
} from "@components/Expressions/ExpressionEmojiField";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  type APIExpression,
  ExpressionType,
  type HttpException,
} from "@mutualzz/types";
import { Box, Slider, Typography } from "@mutualzz/ui-native";
import { SOUND_MAX_BYTES, SOUND_MAX_DURATION_MS } from "@mutualzz/validators";
import type { Expression } from "@stores/objects/Expression";
import { soundPreview, usePreviewingId } from "@utils/soundPreview";
import { useMutation } from "@tanstack/react-query";
import { createAudioPlayer } from "expo-audio";
import { observer } from "mobx-react-lite";
import { PlayIcon, StopIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

const NAME_MAX_LENGTH = 32;
const ZOOM_VIEW_MS = 15_000;
const POSITION_STEP_MS = 100;
const TRIM_STEP_MS = 10;
const TRIM_MIN_GAP_MS = 100;
const PREVIEW_ID = "sound-editor-preview";

const formatSeconds = (milliseconds: number) =>
  (milliseconds / 1000).toFixed(2);

const sliderValue = (value: number | number[]) =>
  Array.isArray(value) ? (value[0] ?? 0) : value;

export interface PickedSoundFile {
  uri: string;
  mimeType: string;
  fileName: string;
  size: number | null;
}

type Props =
  | { file: PickedSoundFile; spaceId?: string; sound?: undefined }
  | { sound: Expression; file?: undefined; spaceId?: undefined };

export const SoundEditorPage = observer(({ file, spaceId, sound }: Props) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const page = useSheetPage();
  const previewingId = usePreviewingId();
  const playing = previewingId === PREVIEW_ID;
  const tooLarge = !!file?.size && file.size > SOUND_MAX_BYTES;

  const [name, setName] = useState(() =>
    sound
      ? sound.name
      : file.fileName.replace(/\.[^.]+$/, "").slice(0, NAME_MAX_LENGTH),
  );
  const [volume, setVolume] = useState(() =>
    Math.round((sound?.volume ?? 1) * 100),
  );
  const [emoji, setEmoji] = useState<ExpressionEmojiValue | null>(() =>
    sound && (sound.emojiId || sound.emojiName)
      ? { emojiId: sound.emojiId, emojiName: sound.emojiName }
      : null,
  );
  const [durationMs, setDurationMs] = useState(0);
  const [viewStart, setViewStart] = useState(0);
  const [trim, setTrim] = useState<[number, number]>([0, 0]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedMs = trim[1] - trim[0];
  const isZoomed = durationMs > ZOOM_VIEW_MS;
  const viewMin = isZoomed ? viewStart : 0;
  const viewMax = isZoomed ? viewStart + ZOOM_VIEW_MS : durationMs;

  useEffect(() => {
    if (!file || tooLarge) return;
    let settled = false;
    const player = createAudioPlayer(file.uri);
    const finish = (totalMs: number | null) => {
      if (settled) return;
      settled = true;
      subscription.remove();
      clearTimeout(timeout);
      player.remove();
      if (!totalMs) {
        setErrors({ general: t("expressions.soundUnreadable") });
        return;
      }
      setDurationMs(totalMs);
      setTrim([0, Math.min(totalMs, SOUND_MAX_DURATION_MS)]);
    };
    const subscription = player.addListener(
      "playbackStatusUpdate",
      (status) => {
        if (status.isLoaded && status.duration > 0)
          finish(Math.round(status.duration * 1000));
      },
    );
    const timeout = setTimeout(() => finish(null), 15_000);
    return () => {
      if (settled) return;
      settled = true;
      subscription.remove();
      clearTimeout(timeout);
      player.remove();
    };
  }, [file, tooLarge, t]);

  useEffect(() => () => soundPreview.stop(), []);

  const handleTrimChange = (value: number | number[]) => {
    if (!Array.isArray(value)) return;
    const movedStart = value[0] !== trim[0];
    let [trimStart, trimEnd] = value as [number, number];

    if (movedStart) {
      trimStart = Math.min(trimStart, trimEnd - TRIM_MIN_GAP_MS);
      if (trimEnd - trimStart > SOUND_MAX_DURATION_MS)
        trimEnd = trimStart + SOUND_MAX_DURATION_MS;
    } else {
      trimEnd = Math.max(trimEnd, trimStart + TRIM_MIN_GAP_MS);
      if (trimEnd - trimStart > SOUND_MAX_DURATION_MS)
        trimStart = trimEnd - SOUND_MAX_DURATION_MS;
    }

    trimStart = Math.max(viewMin, trimStart);
    trimEnd = Math.min(viewMax, trimEnd);
    if (trimStart === trim[0] && trimEnd === trim[1]) return;

    soundPreview.stop();
    setTrim([trimStart, trimEnd]);
  };

  const handlePositionChange = (value: number | number[]) => {
    const nextStart = sliderValue(value);
    const shift = nextStart - viewStart;
    if (shift === 0) return;
    soundPreview.stop();
    setViewStart(nextStart);
    setTrim([trim[0] + shift, trim[1] + shift]);
  };

  const togglePreview = () => {
    if (playing) {
      soundPreview.stop();
      return;
    }
    soundPreview.play(
      sound
        ? { id: PREVIEW_ID, uri: sound.soundUrl, volume: volume / 100 }
        : {
            id: PREVIEW_ID,
            uri: file.uri,
            volume: volume / 100,
            startMs: trim[0],
            endMs: trim[1],
          },
    );
  };

  const { mutate: save, isPending } = useMutation({
    mutationKey: ["save-sound", sound?.id ?? spaceId, file?.uri],
    mutationFn: () => {
      const trimmedName = name.trim();
      const emojiFields = {
        emojiId: emoji?.emojiId ?? null,
        emojiName: emoji?.emojiId ? null : (emoji?.emojiName ?? null),
      };
      if (sound)
        return app.rest.patch<APIExpression>(`/expressions/${sound.id}`, {
          name: trimmedName,
          volume: volume / 100,
          ...emojiFields,
        });

      const formData = new FormData();
      formData.append("expression", {
        uri: file!.uri,
        type: file!.mimeType,
        name: file!.fileName,
      } as unknown as Blob);
      formData.append("type", String(ExpressionType.Sound));
      formData.append("name", trimmedName);
      formData.append("volume", String(volume / 100));
      if (emojiFields.emojiId) formData.append("emojiId", emojiFields.emojiId);
      if (emojiFields.emojiName)
        formData.append("emojiName", emojiFields.emojiName);
      if (trim[0] > 0 || trim[1] < durationMs) {
        formData.append("trimStartMs", String(Math.round(trim[0])));
        formData.append("trimEndMs", String(Math.round(trim[1])));
      }
      if (spaceId) formData.append("spaceId", spaceId);
      return app.rest.putFormData<APIExpression>("expressions", formData);
    },
    onSuccess: async (saved) => {
      soundPreview.stop();
      if (saved) app.expressions.add(saved);
      await page.close();
    },
    onError: (exception: HttpException) => {
      const fieldErrors: Record<string, string> = {};
      for (const fieldError of exception.errors ?? [])
        fieldErrors[fieldError.path] = fieldError.message;
      if (Object.keys(fieldErrors).length === 0)
        fieldErrors.general = exception.message;
      setErrors(fieldErrors);
    },
  });

  const handleSave = () => {
    if (name.trim() === "") {
      setErrors({ name: t("expressions.nameEmpty") });
      return;
    }
    setErrors({});
    save();
  };

  const canPreview = !!sound || durationMs > 0;
  const saveDisabled = !sound && (tooLarge || durationMs === 0);

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={t("expressions.save")}
          pendingLabel={t("expressions.saving")}
          pending={isPending}
          disabled={saveDisabled}
          onPress={handleSave}
        />
      }
    >
      <Box gap={4} pb={2}>
        {!sound && (
          <Typography level="body-xs" textColor="muted">
            {t("expressions.soundFormats")}
          </Typography>
        )}
        {tooLarge && (
          <Typography level="body-sm" variant="plain" color="danger">
            {t("expressions.soundTooLarge")}
          </Typography>
        )}

        {!sound && durationMs > 0 && (
          <Box gap={2}>
            {isZoomed && (
              <Box gap={1}>
                <Typography weight={500} level="body-sm">
                  {t("expressions.trimPosition")}
                </Typography>
                <Slider
                  min={0}
                  max={durationMs - ZOOM_VIEW_MS}
                  step={POSITION_STEP_MS}
                  value={viewStart}
                  onChange={handlePositionChange}
                  valueLabelDisplay="auto"
                  valueLabelFormat={(value) => `${formatSeconds(value)} s`}
                  getAriaLabel={() => t("expressions.trimPosition")}
                />
                <Typography level="body-xs" textColor="muted">
                  {t("expressions.trimPositionHint")}
                </Typography>
              </Box>
            )}
            <Slider
              min={viewMin}
              max={viewMax}
              step={TRIM_STEP_MS}
              value={trim}
              disableSwap
              onChange={handleTrimChange}
              valueLabelDisplay="auto"
              valueLabelFormat={(value) => `${formatSeconds(value)} s`}
              getAriaLabel={(index) =>
                index === 0
                  ? t("expressions.trimStart")
                  : t("expressions.trimEnd")
              }
            />
            <Typography level="body-xs" textColor="muted">
              {durationMs > SOUND_MAX_DURATION_MS
                ? `${t("expressions.trimHint", {
                    seconds: SOUND_MAX_DURATION_MS / 1000,
                  })} `
                : ""}
              {t("expressions.trimSelection", {
                start: formatSeconds(trim[0]),
                end: formatSeconds(trim[1]),
                length: formatSeconds(selectedMs),
              })}
            </Typography>
          </Box>
        )}

        {canPreview && (
          <Button
            variant="soft"
            color="neutral"
            style={{ alignSelf: "flex-start" }}
            startDecorator={
              playing ? (
                <StopIcon size={16} weight="fill" />
              ) : (
                <PlayIcon size={16} weight="fill" />
              )
            }
            onPress={togglePreview}
          >
            {playing
              ? t("expressions.stopPreview")
              : t("expressions.playPreview")}
          </Button>
        )}

        <SheetField
          label={t("expressions.soundName")}
          placeholder={t("expressions.soundNamePlaceholder")}
          value={name}
          onChangeText={(value) => setName(value.slice(0, NAME_MAX_LENGTH))}
          error={errors.name}
        />
        <Box gap={1}>
          <Box
            style={{ flexDirection: "row", justifyContent: "space-between" }}
          >
            <Typography weight={500} level="body-sm">
              {t("expressions.soundVolume")}
            </Typography>
            <Typography level="body-sm" textColor="muted">
              {volume}%
            </Typography>
          </Box>
          <Slider
            min={0}
            max={100}
            value={volume}
            accessibilityLabel={t("expressions.soundVolume")}
            onChange={(value) => setVolume(sliderValue(value))}
          />
        </Box>
        <ExpressionEmojiField
          pickerKey="sound-emoji"
          label={t("expressions.soundEmoji")}
          caption={errors.emojiId ?? t("expressions.soundEmojiHint")}
          value={emoji}
          onChange={setEmoji}
        />
        {errors.general && (
          <Typography level="body-sm" variant="plain" color="danger">
            {errors.general}
          </Typography>
        )}
      </Box>
    </SheetPage>
  );
});
