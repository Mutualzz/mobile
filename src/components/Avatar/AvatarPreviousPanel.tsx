import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import { ImageFormat, type Sizes } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { useScaledAvatarEditorSizes } from "@utils/accessibilityLayout";
import { observer } from "mobx-react-lite";
import { TrashIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable } from "react-native";

interface Props {
  saving: boolean;
  onSave: (avatar: string) => void;
  onError: (message: string) => void;
}

export const AvatarPreviousPanel = observer(
  ({ saving, onSave, onError }: Props) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const { theme } = useTheme();
    const app = useAppStore();
    const avatarSizes = useScaledAvatarEditorSizes();

    const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);
    const [deleting, setDeleting] = useState(false);

    const account = app.account;
    if (!account) return null;

    const busy = saving || deleting;

    const deleteSelectedAvatar = async () => {
      if (selectedAvatar === null) return;

      setDeleting(true);
      try {
        const { avatar } = await app.rest.delete<{ avatar: string }>(
          "@me/previousAvatar",
          { avatar: selectedAvatar },
        );
        account.removePreviousAvatar(avatar);
        setSelectedAvatar(null);
      } catch {
        onError(t("profile.failedRemoveAvatar"));
      } finally {
        setDeleting(false);
      }
    };

    if (account.previousAvatars.length === 0)
      return (
        <Box style={{ gap: 4 }}>
          <Typography textColor="muted" level="body-sm">
            {t("profile.noPreviousAvatars")}
          </Typography>
          <Typography textColor="muted" level="body-xs">
            {t("profile.avatar.presets.previousAutoSaveHint")}
          </Typography>
        </Box>
      );

    return (
      <Box style={{ gap: 16 }}>
        <Box
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 16,
          }}
        >
          {account.previousAvatars.map((hash) => {
            const selected = selectedAvatar === hash;

            return (
              <Pressable
                key={hash}
                disabled={busy}
                onPress={() => setSelectedAvatar(hash)}
                accessibilityRole="button"
                accessibilityLabel={t(
                  "profile.avatar.presets.previousAvatarAlt",
                )}
                accessibilityState={{ selected }}
                style={{
                  width: avatarSizes.tile,
                  height: avatarSizes.tile,
                  borderRadius: 9999,
                  overflow: "hidden",
                  borderWidth: selected ? 2 : 0,
                  borderColor: theme.colors.primary,
                }}
              >
                <Image
                  source={{
                    uri: account.constructAvatarUrl(
                      hash.startsWith("a_"),
                      "light",
                      128 as Sizes,
                      ImageFormat.PNG,
                      hash,
                    ),
                  }}
                  style={{ width: "100%", height: "100%" }}
                />
              </Pressable>
            );
          })}
        </Box>

        <Typography textColor="muted" level="body-xs">
          {t("profile.avatar.presets.previousAutoSaveHint")}
        </Typography>

        <Box style={{ flexDirection: "row", gap: 8 }}>
          <Button
            color="success"
            style={{ flex: 1 }}
            disabled={selectedAvatar === null || busy}
            onPress={() => {
              if (selectedAvatar !== null) onSave(selectedAvatar);
            }}
          >
            {tCommon("save")}
          </Button>
          <Button
            color="danger"
            variant="soft"
            disabled={selectedAvatar === null || busy}
            startDecorator={<TrashIcon size={14} />}
            onPress={() => void deleteSelectedAvatar()}
            accessibilityLabel={tCommon("delete")}
          >
            {tCommon("delete")}
          </Button>
        </Box>
      </Box>
    );
  },
);
