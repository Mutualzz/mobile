import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { useExpressionUpload } from "@components/UserSettings/ExpressionUploadPage";
import { useAppStore } from "@hooks/useStores";
import { ExpressionType } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Expression } from "@stores/objects/Expression";
import { useExpressionThumbnailStyle } from "@utils/accessibilityLayout";
import { observer } from "mobx-react-lite";
import { TrashIcon } from "phosphor-react-native";
import { Image } from "react-native";
import { useTranslation } from "react-i18next";

const STICKER_LIMIT = 100;

const StickerRow = observer(({ expression }: { expression: Expression }) => {
  const { t } = useTranslation("settings");
  const thumbnailStyle = useExpressionThumbnailStyle();

  return (
    <Paper
      variant="plain"
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        padding: 12,
        borderRadius: 10,
        minWidth: 0,
      }}
    >
      <Image source={{ uri: expression.url }} style={thumbnailStyle} />
      <Typography
        level="body-sm"
        style={{ flex: 1, minWidth: 0 }}
        truncate="single"
      >
        :{expression.name}:
      </Typography>
      <IconButton
        padding={6}
        size={16}
        color="danger"
        variant="soft"
        onPress={() => void expression.delete()}
        accessibilityLabel={t("expressions.deleteNamed", {
          name: expression.name,
        })}
      >
        <TrashIcon weight="fill" />
      </IconButton>
    </Paper>
  );
});

const StickerSection = ({
  title,
  expressions,
}: {
  title: string;
  expressions: Expression[];
}) => {
  if (expressions.length === 0) return null;

  return (
    <SettingsSection title={title}>
      <Box style={{ gap: 8 }}>
        {expressions.map((expression) => (
          <StickerRow key={expression.id} expression={expression} />
        ))}
      </Box>
    </SettingsSection>
  );
};

export const UserStickersTab = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const uploadExpression = useExpressionUpload(ExpressionType.Sticker);
  const account = app.account;

  if (!account) return null;

  const stickers = app.expressions.stickers.filter(
    (expression) => expression.authorId === account.id && !expression.spaceId,
  );

  const staticStickers = stickers.filter((sticker) => !sticker.animated);
  const animatedStickers = stickers.filter((sticker) => sticker.animated);

  const handleUpload = () => {
    if (stickers.length >= STICKER_LIMIT) return;

    void uploadExpression();
  };

  return (
    <Box style={{ gap: 16, minWidth: 0 }}>
      <SettingsSection>
        <Typography level="body-sm" color="warning" variant="plain">
          {t("expressions.stickerLimitMobile", { limit: STICKER_LIMIT })}
        </Typography>
        <Typography level="body-sm" textColor="muted">
          {t("expressions.slotsAvailable", {
            count: STICKER_LIMIT - stickers.length,
          })}
        </Typography>
        <Button
          color="success"
          disabled={stickers.length >= STICKER_LIMIT}
          style={{ alignSelf: "flex-start" }}
          onPress={handleUpload}
        >
          {t("expressions.uploadSticker")}
        </Button>
      </SettingsSection>

      <StickerSection
        title={t("expressions.stickers")}
        expressions={staticStickers}
      />
      <StickerSection
        title={t("expressions.animatedStickers")}
        expressions={animatedStickers}
      />

      {stickers.length === 0 && (
        <Typography
          level="body-sm"
          textColor="muted"
          style={{ textAlign: "center", paddingVertical: 32 }}
        >
          {t("expressions.noStickers")}
        </Typography>
      )}
    </Box>
  );
});
