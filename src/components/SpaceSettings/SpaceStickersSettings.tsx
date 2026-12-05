import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { useExpressionUpload } from "@components/UserSettings/ExpressionUploadPage";
import { useAppStore } from "@hooks/useStores";
import { Box, Divider, Typography } from "@mutualzz/ui-native";
import { ExpressionType } from "@mutualzz/types";
import type { Expression } from "@stores/objects/Expression";
import type { Space } from "@stores/objects/Space";
import { useExpressionThumbnailStyle } from "@utils/accessibilityLayout";
import { observer } from "mobx-react-lite";
import { TrashIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Image } from "react-native";

const STICKER_LIMIT = 100;

interface Props {
  space: Space;
}

const StickerRow = observer(
  ({ expression, space }: { expression: Expression; space: Space }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const thumbnailStyle = useExpressionThumbnailStyle();
    const canManage =
      space.members.me?.hasPermission("ManageExpressions") ||
      expression.authorId === app.account?.id;

    if (expression.spaceId !== space.id) return null;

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
        {canManage && (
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
        )}
      </Paper>
    );
  },
);

const StickerSection = ({
  title,
  expressions,
  space,
}: {
  title: string;
  expressions: Expression[];
  space: Space;
}) => {
  if (expressions.length === 0) return null;

  return (
    <Paper
      style={{
        padding: 12,
        borderRadius: 12,
        gap: 8,
        minWidth: 0,
      }}
    >
      <Typography level="body-md" weight={700}>
        {title}
      </Typography>
      <Divider lineColor="muted" />
      <Box style={{ gap: 8 }}>
        {expressions.map((expression) => (
          <StickerRow
            key={expression.id}
            expression={expression}
            space={space}
          />
        ))}
      </Box>
    </Paper>
  );
};

export const SpaceStickersSettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const { t: tSettings } = useTranslation("settings");
  const uploadExpression = useExpressionUpload(
    ExpressionType.Sticker,
    space.id,
  );

  const stickers = Array.from(space.expressions.values()).filter(
    (expression) =>
      expression.spaceId === space.id &&
      expression.type === ExpressionType.Sticker,
  );

  const staticStickers = stickers.filter((sticker) => !sticker.animated);
  const animatedStickers = stickers.filter((sticker) => sticker.animated);

  const canUpload =
    space.members.me?.hasAnyPermission([
      "ManageExpressions",
      "CreateExpressions",
    ]) ?? false;

  return (
    <Box style={{ gap: 16, minWidth: 0 }}>
      <Box style={{ gap: 12 }}>
        <Box style={{ gap: 4 }}>
          <Typography level="body-sm" color="warning" variant="plain">
            {t("expressions.stickerLimit")}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {tSettings("expressions.slotsAvailable", {
              count: STICKER_LIMIT - stickers.length,
            })}
          </Typography>
        </Box>
        {canUpload && (
          <Button
            color="success"
            style={{ alignSelf: "flex-start" }}
            onPress={() => void uploadExpression()}
          >
            {tSettings("expressions.uploadSticker")}
          </Button>
        )}
      </Box>

      <StickerSection
        title={tSettings("expressions.stickers")}
        expressions={staticStickers}
        space={space}
      />
      <StickerSection
        title={tSettings("expressions.animatedStickers")}
        expressions={animatedStickers}
        space={space}
      />

      {stickers.length === 0 && (
        <Typography
          level="body-sm"
          textColor="muted"
          style={{ textAlign: "center", paddingVertical: 32 }}
        >
          {t("expressions.emptyStickers")}
        </Typography>
      )}
    </Box>
  );
});
