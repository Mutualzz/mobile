import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { APIExpression, HttpException } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import {
  sanitizeEmojiName,
  sanitizeEmojiNameInput,
} from "@mutualzz/validators";
import type { Expression } from "@stores/objects/Expression";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet } from "react-native";

const NAME_MAX_LENGTH = 32;
const PREVIEW_SIZE = 64;

export const EmojiRenamePage = observer(({ emoji }: { emoji: Expression }) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const page = useSheetPage();
  const [name, setName] = useState(emoji.name);
  const [error, setError] = useState<string | null>(null);

  const { mutate: save, isPending } = useMutation({
    mutationKey: ["rename-emoji", emoji.id],
    mutationFn: (finalName: string) =>
      app.rest.patch<APIExpression>(`/expressions/${emoji.id}`, {
        name: finalName,
      }),
    onSuccess: async (saved) => {
      if (saved) app.expressions.add(saved);
      await page.close();
    },
    onError: (exception: HttpException) =>
      setError(
        exception.errors?.find((fieldError) => fieldError.path === "name")
          ?.message ?? exception.message,
      ),
  });

  const handleSave = () => {
    const finalName = sanitizeEmojiName(name);
    if (finalName === "") {
      setError(t("expressions.nameEmpty"));
      return;
    }
    if (finalName === emoji.name) {
      void page.close();
      return;
    }
    setError(null);
    save(finalName);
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
        <Box style={styles.preview}>
          <Image
            source={{ uri: emoji.url }}
            style={styles.previewImage}
            resizeMode="contain"
          />
        </Box>
        <SheetField
          label={t("expressions.expressionName")}
          placeholder={t("expressions.expressionNamePlaceholder")}
          value={name}
          onChangeText={(value) =>
            setName(sanitizeEmojiNameInput(value).slice(0, NAME_MAX_LENGTH))
          }
          startDecorator={<Typography textColor="muted">:</Typography>}
          endDecorator={<Typography textColor="muted">:</Typography>}
          autoCorrect={false}
          autoCapitalize="none"
          error={error}
          returnKeyType="done"
          onSubmitEditing={handleSave}
        />
      </Box>
    </SheetPage>
  );
});

const styles = StyleSheet.create({
  preview: {
    alignItems: "center",
  },
  previewImage: {
    width: PREVIEW_SIZE,
    height: PREVIEW_SIZE,
  },
});
