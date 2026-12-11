import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import { useExpressionPickerSheet } from "@components/Expression/ExpressionPicker";
import { RoleIconImage } from "@components/Role/RoleIcon";
import { SettingsCard } from "@components/UserSettings/SettingsField";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Expression } from "@stores/objects/Expression";
import type { Role } from "@stores/objects/Role";
import type { PickerEmoji, SkinTone } from "@utils/emojis/emojiPickerData";
import { unifiedToEmoji } from "@utils/emojis/unified";
import { observer } from "mobx-react-lite";
import { ShieldIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Keyboard, StyleSheet } from "react-native";
import ImagePicker from "react-native-image-crop-picker";

export type RoleIconChange =
  | { type: "upload"; uri: string; mime: string }
  | { type: "unicode"; emoji: string }
  | { type: "custom"; emojiId: string; previewUrl: string }
  | { type: "remove" };

export interface RoleIconPreview {
  imageUrl: string | null;
  unicodeEmoji: string | null;
}

export const resolveRoleIconPreview = (
  role: Role,
  change: RoleIconChange | null,
): RoleIconPreview => {
  if (!change)
    return { imageUrl: role.iconUrl, unicodeEmoji: role.unicodeEmoji };
  if (change.type === "remove") return { imageUrl: null, unicodeEmoji: null };
  if (change.type === "unicode")
    return { imageUrl: null, unicodeEmoji: change.emoji };
  if (change.type === "upload")
    return { imageUrl: change.uri, unicodeEmoji: null };
  return { imageUrl: change.previewUrl, unicodeEmoji: null };
};

interface Props {
  role: Role;
  change: RoleIconChange | null;
  disabled: boolean;
  onChange: (change: RoleIconChange | null) => void;
}

const ICON_PREVIEW_SIZE = 48;

export const RoleIconPicker = observer(
  ({ role, change, disabled, onChange }: Props) => {
    const { t } = useTranslation("space");
    const app = useAppStore();
    const openExpressionPicker = useExpressionPickerSheet();
    const preview = resolveRoleIconPreview(role, change);
    const hasPreview = !!preview.imageUrl || !!preview.unicodeEmoji;

    const handleUpload = () => {
      ImagePicker.openPicker({ mediaType: "photo" })
        .then((image) =>
          onChange({
            type: "upload",
            uri: image.path,
            mime: image.mime ?? "image/png",
          }),
        )
        .catch(() => {
          return;
        });
    };

    const handleSelectEmoji = (emoji: PickerEmoji, skinTone: SkinTone) => {
      const unified =
        (skinTone && emoji.skinVariations?.[skinTone]?.unified) ||
        emoji.unified;
      onChange({ type: "unicode", emoji: unifiedToEmoji(unified) });
    };

    const handleSelectCustomEmoji = (expression: Expression) => {
      onChange({
        type: "custom",
        emojiId: expression.id,
        previewUrl: expression.url,
      });
    };

    const openEmojiPicker = () => {
      Keyboard.dismiss();
      openExpressionPicker(
        null,
        {
          onSelectEmoji: handleSelectEmoji,
          onSelectCustomEmoji: handleSelectCustomEmoji,
          onSelectGif: () => undefined,
          onSelectSticker: () => undefined,
          customEmojiFilter: (expression) =>
            !!role.space?.expressions.has(expression.id) ||
            (!expression.spaceId && expression.authorId === app.account?.id),
        },
        { emojiOnly: true },
      );
    };

    return (
      <SettingsCard
        title={t("roles.display.roleIcon")}
        description={t("roles.display.roleIconHint")}
        gap={12}
      >
        <Box style={styles.row}>
          <Box style={styles.preview}>
            {hasPreview ? (
              <RoleIconImage
                imageUrl={preview.imageUrl}
                unicodeEmoji={preview.unicodeEmoji}
                size={ICON_PREVIEW_SIZE}
              />
            ) : (
              <ShieldIcon
                weight="fill"
                size={ICON_PREVIEW_SIZE * 0.75}
                color={role.color}
              />
            )}
          </Box>
          <Box style={styles.actions}>
            <Button
              size="sm"
              variant="soft"
              disabled={disabled}
              onPress={handleUpload}
            >
              {t("roles.display.uploadIcon")}
            </Button>
            <Button
              size="sm"
              variant="soft"
              disabled={disabled}
              onPress={openEmojiPicker}
            >
              {t("roles.display.chooseEmoji")}
            </Button>
            {hasPreview ? (
              <Button
                size="sm"
                variant="plain"
                color="danger"
                disabled={disabled}
                onPress={() =>
                  onChange(role.hasIcon ? { type: "remove" } : null)
                }
              >
                {t("roles.display.removeIcon")}
              </Button>
            ) : null}
          </Box>
        </Box>
        <Typography level="body-xs" textColor="muted">
          {t("roles.display.roleIconSize")}
        </Typography>
      </SettingsCard>
    );
  },
);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  preview: {
    width: ICON_PREVIEW_SIZE,
    height: ICON_PREVIEW_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
});
