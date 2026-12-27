import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import {
  emojiValueFromTag,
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
import { Box, Typography } from "@mutualzz/ui-native";
import {
  sanitizeStickerName,
  sanitizeStickerNameInput,
} from "@mutualzz/validators";
import type { Expression } from "@stores/objects/Expression";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet } from "react-native";

const NAME_MAX_LENGTH = 32;
const DESCRIPTION_MAX_LENGTH = 100;
const PREVIEW_SIZE = 160;

export interface PickedStickerFile {
  uri: string;
  mimeType: string;
  fileName: string;
}

type Props =
  | { file: PickedStickerFile; spaceId?: string; sticker?: undefined }
  | { sticker: Expression; file?: undefined; spaceId?: undefined };

export const StickerEditorPage = observer(
  ({ file, spaceId, sticker }: Props) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const page = useSheetPage();
    const [name, setName] = useState(() =>
      sticker
        ? sticker.name
        : sanitizeStickerName(
            sanitizeStickerNameInput(
              file.fileName.replace(/\.[^.]+$/, ""),
            ).slice(0, NAME_MAX_LENGTH),
          ),
    );
    const [description, setDescription] = useState(sticker?.description ?? "");
    const [relatedEmoji, setRelatedEmoji] =
      useState<ExpressionEmojiValue | null>(() =>
        emojiValueFromTag(sticker?.tags),
      );
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [generalError, setGeneralError] = useState<string | null>(null);

    const relatedEmojiTag =
      relatedEmoji?.emojiId ?? relatedEmoji?.emojiName ?? null;

    const { mutate: save, isPending } = useMutation({
      mutationKey: ["save-sticker", sticker?.id ?? spaceId, file?.uri],
      mutationFn: () => {
        const finalName = sanitizeStickerName(name);
        const trimmedDescription = description.trim();
        if (sticker)
          return app.rest.patch<APIExpression>(`/expressions/${sticker.id}`, {
            name: finalName,
            description: trimmedDescription || null,
            tags: relatedEmojiTag,
          });

        const formData = new FormData();
        formData.append("expression", {
          uri: file!.uri,
          type: file!.mimeType,
          name: file!.fileName,
        } as unknown as Blob);
        formData.append("type", String(ExpressionType.Sticker));
        formData.append("name", finalName);
        if (trimmedDescription)
          formData.append("description", trimmedDescription);
        if (relatedEmojiTag) formData.append("tags", relatedEmojiTag);
        if (spaceId) formData.append("spaceId", spaceId);
        return app.rest.putFormData<APIExpression>("expressions", formData);
      },
      onSuccess: async (saved) => {
        if (saved) app.expressions.add(saved);
        await page.close();
      },
      onError: (exception: HttpException) => {
        const fieldErrors: Record<string, string> = {};
        for (const fieldError of exception.errors ?? [])
          fieldErrors[fieldError.path] = fieldError.message;
        setErrors(fieldErrors);
        setGeneralError(
          Object.keys(fieldErrors).length === 0 ? exception.message : null,
        );
      },
    });

    const handleSave = () => {
      if (sanitizeStickerName(name) === "") {
        setErrors({ name: t("expressions.nameEmpty") });
        return;
      }
      setErrors({});
      setGeneralError(null);
      save();
    };

    return (
      <SheetPage
        footer={
          <SheetFooter
            label={t("expressions.save")}
            pendingLabel={t("expressions.saving")}
            pending={isPending}
            onPress={handleSave}
          />
        }
      >
        <Box gap={4} pb={2}>
          <Box gap={1.5} style={styles.preview}>
            <Image
              source={{ uri: sticker ? sticker.url : file.uri }}
              style={styles.previewImage}
              resizeMode="contain"
            />
            <Typography
              level="body-xs"
              textColor="muted"
              style={styles.centerText}
            >
              {sticker
                ? t("expressions.stickerPreviewHint")
                : t("expressions.stickerFormatsMobile")}
            </Typography>
          </Box>
          <SheetField
            label={t("expressions.stickerName")}
            placeholder={t("expressions.stickerNamePlaceholder")}
            value={name}
            onChangeText={(value) =>
              setName(sanitizeStickerNameInput(value).slice(0, NAME_MAX_LENGTH))
            }
            autoCorrect={false}
            error={errors.name}
          />
          <SheetField
            label={t("expressions.stickerDescription")}
            placeholder={t("expressions.stickerDescriptionPlaceholder")}
            caption={t("expressions.stickerDescriptionHint")}
            value={description}
            onChangeText={(value) =>
              setDescription(value.slice(0, DESCRIPTION_MAX_LENGTH))
            }
            error={errors.description}
          />
          <ExpressionEmojiField
            pickerKey="sticker-related-emoji"
            label={t("expressions.relatedEmoji")}
            caption={errors.tags ?? t("expressions.relatedEmojiHint")}
            value={relatedEmoji}
            onChange={setRelatedEmoji}
          />
          {generalError && (
            <Typography level="body-sm" variant="plain" color="danger">
              {generalError}
            </Typography>
          )}
        </Box>
      </SheetPage>
    );
  },
);

const styles = StyleSheet.create({
  preview: {
    alignItems: "center",
  },
  previewImage: {
    width: PREVIEW_SIZE,
    height: PREVIEW_SIZE,
  },
  centerText: {
    textAlign: "center",
  },
});
