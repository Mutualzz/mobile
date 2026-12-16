import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  ExpressionType,
  type APIExpression,
  type HttpException,
} from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import {
  sanitizeEmojiName,
  sanitizeEmojiNameInput,
  sanitizeStickerName,
  sanitizeStickerNameInput,
} from "@mutualzz/validators";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { XIcon } from "phosphor-react-native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Image,
  InteractionManager,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import ImagePicker from "react-native-image-crop-picker";

const PREVIEW_SIZE = 64;
const MAX_NAME_LENGTH = 32;

interface PickedImage {
  uri: string;
  mimeType: string;
  fileName: string;
}

interface ExpressionUploadPageProps extends PickedImage {
  type: ExpressionType;
  spaceId?: string;
}

function sanitizeName(type: ExpressionType, value: string) {
  const sanitized =
    type === ExpressionType.Sticker
      ? sanitizeStickerNameInput(value)
      : sanitizeEmojiNameInput(value);
  return sanitized.slice(0, MAX_NAME_LENGTH);
}

function finalizeName(type: ExpressionType, value: string) {
  return type === ExpressionType.Sticker
    ? sanitizeStickerName(value)
    : sanitizeEmojiName(value);
}

const ExpressionUploadPage = observer(
  ({ type, uri, mimeType, fileName, spaceId }: ExpressionUploadPageProps) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const page = useSheetPage();
    const { theme } = useTheme();
    const isSticker = type === ExpressionType.Sticker;
    const [name, setName] = useState(() =>
      finalizeName(type, sanitizeName(type, fileName.replace(/\.[^.]+$/, ""))),
    );
    const [nameError, setNameError] = useState<string | null>(null);

    const { mutate: upload, isPending } = useMutation({
      mutationKey: ["expression-upload", type, spaceId, uri],
      mutationFn: () => {
        const formData = new FormData();
        formData.append("expression", {
          uri,
          type: mimeType,
          name: fileName,
        } as unknown as Blob);
        formData.append("type", String(type));
        formData.append("name", finalizeName(type, name));
        if (spaceId) formData.append("spaceId", spaceId);
        return app.rest.putFormData<APIExpression>("expressions", formData);
      },
      onSuccess: async (created) => {
        if (created) {
          app.expressions.add(created);
          if (spaceId) app.spaces.get(spaceId)?.addExpression(created);
        }
        await page.close();
        void ImagePicker.clean();
      },
      onError: (exception: HttpException) => {
        const apiNameError = exception.errors?.find(
          (fieldError) => fieldError.path === "name",
        );
        if (apiNameError) setNameError(apiNameError.message);
      },
    });

    const handleFinish = () => {
      if (finalizeName(type, name) === "") {
        setNameError(t("expressions.nameEmpty"));
        return;
      }
      setNameError(null);
      upload();
    };

    return (
      <SheetPage
        footer={
          <SheetFooter
            label={tCommon("finish")}
            pending={isPending}
            onPress={handleFinish}
          />
        }
      >
        <View style={styles.body}>
          <View style={styles.preview}>
            <Typography level="body-sm">{t("profile.preview")}</Typography>
            <Image
              source={{ uri }}
              style={styles.previewImage}
              resizeMode="contain"
            />
          </View>
          <SheetField
            label={
              isSticker
                ? t("expressions.stickerName")
                : t("expressions.expressionName")
            }
            placeholder={
              isSticker
                ? t("expressions.stickerNamePlaceholder")
                : t("expressions.expressionNamePlaceholder")
            }
            value={name}
            onChangeText={(value) => setName(sanitizeName(type, value))}
            autoCorrect={false}
            error={nameError}
            endDecorator={
              name.trim().length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tCommon("clear")}
                  hitSlop={8}
                  onPress={() => setName("")}
                >
                  <XIcon size={16} color={theme.typography.colors.muted} />
                </Pressable>
              ) : null
            }
          />
        </View>
      </SheetPage>
    );
  },
);

export function useExpressionUpload(type: ExpressionType, spaceId?: string) {
  const { show } = useSheet();
  const { t } = useTranslation("settings");

  return useCallback(async () => {
    let image: Awaited<ReturnType<typeof ImagePicker.openPicker>>;
    try {
      image = await ImagePicker.openPicker({
        mediaType: "photo",
        cropping: false,
      });
    } catch {
      return;
    }
    const picked: PickedImage = {
      uri: image.path,
      mimeType: image.mime ?? "image/png",
      fileName:
        image.filename ??
        image.path.split("/").pop() ??
        (type === ExpressionType.Sticker ? "sticker.png" : "emoji.png"),
    };
    InteractionManager.runAfterInteractions(() =>
      show(<ExpressionUploadPage {...picked} type={type} spaceId={spaceId} />, {
        key: "expression-upload",
        title:
          type === ExpressionType.Sticker
            ? t("expressions.uploadStickerTitle")
            : t("expressions.uploadEmojiTitle"),
      }),
    );
  }, [show, spaceId, t, type]);
}

const styles = StyleSheet.create({
  body: {
    gap: 16,
    paddingBottom: 8,
  },
  preview: {
    alignItems: "center",
    gap: 6,
  },
  previewImage: {
    width: PREVIEW_SIZE,
    height: PREVIEW_SIZE,
    borderRadius: 8,
  },
});
