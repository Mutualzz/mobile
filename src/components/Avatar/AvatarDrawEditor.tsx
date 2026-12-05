import {
  drawCanvasPngDataUri,
  exportDrawCanvasToBase64,
} from "@components/Avatar/drawCanvasExport";
import {
  ProfileDrawCanvas,
  renderStrokesToSvg,
  type DrawCanvasState,
} from "@components/Profile/widgets/editor/ProfileDrawCanvas";
import { AVATAR_DRAW_CANVAS_SIZE } from "@components/Profile/widgets/editor/drawCanvas.constants";
import { useAppStore } from "@hooks/useStores";
import type { APIPrivateUser } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface Props {
  onClose: () => void;
  onUploaded: () => void;
  initialDraftId?: string | null;
}

export const AvatarDrawEditor = observer(
  ({ onClose, onUploaded, initialDraftId = null }: Props) => {
    const app = useAppStore();
    const insets = useSafeAreaInsets();
    const { t } = useTranslation("settings");
    const account = app.account;

    const [initialState] = useState<DrawCanvasState | null>(() =>
      initialDraftId
        ? (app.drafts.getAvatarDraft(initialDraftId)?.state ?? null)
        : null,
    );
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!account) return null;

    const uploadDrawnAvatar = async (state: DrawCanvasState) => {
      if (state.strokes.length === 0) {
        setError(t("profile.avatar.draw.drawBeforeSaving"));
        return;
      }

      setSaving(true);
      setError(null);

      try {
        const base64 = await exportDrawCanvasToBase64(state, {
          circular: true,
        });
        if (!base64) {
          throw new Error(t("profile.avatar.draw.failedExportDrawing"));
        }

        const formData = new FormData();
        formData.append("avatar", {
          uri: drawCanvasPngDataUri(base64),
          type: "image/png",
          name: "avatar.png",
        } as unknown as Blob);

        const updated = await app.rest.patchFormData<APIPrivateUser>(
          "@me",
          formData,
        );
        account.update(updated);
        onUploaded();
      } catch (uploadError) {
        setError(getErrorMessage(uploadError, t("profile.failedUploadAvatar")));
      } finally {
        setSaving(false);
      }
    };

    return (
      <Box
        style={{
          flex: 1,
          minHeight: 0,
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: insets.bottom + 16,
        }}
      >
        <ProfileDrawCanvas
          initial={initialState}
          canvasSize={AVATAR_DRAW_CANVAS_SIZE}
          maskShape="circle"
          defaultBackgroundColor="#ffffff"
          saveLabel={
            saving
              ? t("expressions.uploading")
              : t("profile.avatar.draw.saveAvatar")
          }
          disableActions={saving}
          onCancel={onClose}
          onSave={(state) => {
            void uploadDrawnAvatar(state);
          }}
          onSaveDraft={(state) => {
            app.drafts.saveAvatarDraft(renderStrokesToSvg(state), state);
          }}
        />

        {error && (
          <Typography level="body-sm" color="danger" variant="plain">
            {error}
          </Typography>
        )}
      </Box>
    );
  },
);

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return fallback;
}
