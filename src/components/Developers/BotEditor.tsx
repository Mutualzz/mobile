import { Button } from "@components/Button";
import { CheckboxRow } from "@components/Developers/CheckboxRow";
import { UserAvatar } from "@components/User/UserAvatar";
import {
  SettingsCard,
  SettingsSection,
} from "@components/UserSettings/SettingsField";
import { useSettingsDraft } from "@contexts/SettingsDrafts.context";
import { botInstallQueryKey } from "@hooks/useBotInstall";
import { useDraft } from "@hooks/useDraft";
import { useAppStore } from "@hooks/useStores";
import {
  type ApplicationBotFlag,
  applicationBotFlags,
  BitField,
} from "@mutualzz/bitfield";
import { formatRestError } from "@mutualzz/client";
import type { APIApplicationBot, APIUser } from "@mutualzz/types";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { pickProfileImageAsset } from "@utils/profileImagePicker";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

const AVATAR_CROP_SIZE = 512;

interface Props {
  bot: APIApplicationBot;
  botUser: APIUser;
  onBotChange: (bot: APIApplicationBot) => void;
  onBotUserChange: (botUser: APIUser) => void;
  children: ReactNode;
}

const pickEditable = (bot: APIApplicationBot, botUser: APIUser) => ({
  name: botUser.globalName ?? "",
  flags: bot.flags,
});

export const BotEditor = observer(
  ({ bot, botUser, onBotChange, onBotUserChange, children }: Props) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const queryClient = useQueryClient();
    const botPath = `/applications/${bot.applicationId}/bot`;

    const { draft, dirty, changes, reset, setDraft, commitBase } = useDraft(
      () => pickEditable(bot, botUser),
    );
    const flags = BitField.fromString(applicationBotFlags, draft.flags);

    const showError = (error: unknown) =>
      app.toasts.error(formatRestError(error, t("applications.error")));

    const { mutate: save, isPending: saving } = useMutation({
      mutationFn: async () => {
        const savedUser =
          changes.name === undefined
            ? botUser
            : await app.rest.patch<APIUser>(`${botPath}/user`, {
                globalName: changes.name.trim(),
              });
        onBotUserChange(savedUser);

        const savedBot =
          changes.flags === undefined
            ? bot
            : await app.rest.patch<APIApplicationBot>(botPath, {
                flags: changes.flags,
              });
        onBotChange(savedBot);

        return pickEditable(savedBot, savedUser);
      },
      onSuccess: (saved) => {
        commitBase(saved);
        void queryClient.invalidateQueries({
          queryKey: botInstallQueryKey(bot.applicationId),
        });
        app.toasts.success(t("applications.saved"));
      },
      onError: showError,
    });

    const { mutate: changeAvatar, isPending: uploading } = useMutation({
      mutationFn: async () => {
        const image = await pickProfileImageAsset({
          cropWidth: AVATAR_CROP_SIZE,
          cropHeight: AVATAR_CROP_SIZE,
        });
        if (!image) return null;

        const formData = new FormData();
        formData.append("avatar", {
          uri: image.path,
          type: image.mime,
          name: image.name,
        } as unknown as Blob);
        return app.rest.patchFormData<APIUser>(`${botPath}/user`, formData);
      },
      onSuccess: (updated) => {
        if (updated) onBotUserChange(updated);
      },
      onError: showError,
    });

    useSettingsDraft({
      dirty,
      saving,
      canSave: !saving && draft.name.trim().length >= 2,
      onSave: () => save(),
      onReset: reset,
    });

    const setFlag = (flag: ApplicationBotFlag, enabled: boolean) =>
      setDraft((previous) => ({
        ...previous,
        flags: BitField.fromString(applicationBotFlags, previous.flags)
          .set(flag, enabled)
          .toString(),
      }));

    return (
      <>
        <SettingsCard gap={12}>
          <Box flexDirection="row" alignItems="center" gap={3}>
            <UserAvatar user={botUser} size={64} />
            <Button
              size="sm"
              variant="outlined"
              disabled={uploading}
              loading={uploading}
              onPress={() => changeAvatar()}
            >
              {t("bot.changeAvatar")}
            </Button>
          </Box>
          <Box gap={0.5}>
            <Typography weight={500}>{t("bot.name")}</Typography>
            <InputDefault
              fullWidth
              value={draft.name}
              maxLength={32}
              accessibilityLabel={t("bot.name")}
              onChangeText={(name) =>
                setDraft((previous) => ({ ...previous, name }))
              }
            />
          </Box>
        </SettingsCard>

        {children}

        <SettingsSection>
          <CheckboxRow
            title={t("bot.public")}
            description={t("bot.publicHint")}
            checked={flags.has("Public")}
            onChange={(checked) => setFlag("Public", checked)}
          />
          <CheckboxRow
            title={t("bot.messageContent")}
            description={t("bot.messageContentHint")}
            checked={flags.has("MessageContent")}
            onChange={(checked) => setFlag("MessageContent", checked)}
          />
        </SettingsSection>
      </>
    );
  },
);
