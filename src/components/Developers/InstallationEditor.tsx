import { CheckboxRow } from "@components/Developers/CheckboxRow";
import { CopyCard } from "@components/Developers/CopyCard";
import { spacePermissionGroups } from "@components/SpaceSettings/permissionGroups";
import {
  SettingsCard,
  SettingsSection,
} from "@components/UserSettings/SettingsField";
import { useSettingsDraft } from "@contexts/SettingsDrafts.context";
import { botInstallQueryKey } from "@hooks/useBotInstall";
import { useDraft } from "@hooks/useDraft";
import { useAppStore } from "@hooks/useStores";
import {
  BitField,
  type PermissionFlag,
  permissionFlags,
} from "@mutualzz/bitfield";
import { formatRestError } from "@mutualzz/client";
import {
  type APIApplicationBot,
  ApplicationIntegrationType,
} from "@mutualzz/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { buildBotInviteUrl, buildUserInstallUrl } from "@utils/appUrl";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  bot: APIApplicationBot;
  onBotChange: (bot: APIApplicationBot) => void;
}

const { SpaceInstall, UserInstall } = ApplicationIntegrationType;

const pickEditable = (bot: APIApplicationBot) => ({
  allow: BigInt(bot.defaultPermissions),
  spaceInstall: bot.integrationTypes.includes(SpaceInstall),
  userInstall: bot.integrationTypes.includes(UserInstall),
});

export const InstallationEditor = observer(({ bot, onBotChange }: Props) => {
  const { t } = useTranslation("settings");
  const { t: tSpace } = useTranslation("space");
  const app = useAppStore();
  const queryClient = useQueryClient();
  const { draft, dirty, reset, setDraft, commitBase } = useDraft(() =>
    pickEditable(bot),
  );
  const selected = BitField.fromBits(permissionFlags, draft.allow);

  const { mutate: save, isPending: saving } = useMutation({
    mutationFn: () =>
      app.rest.patch<APIApplicationBot>(
        `/applications/${bot.applicationId}/bot`,
        {
          defaultPermissions: draft.allow.toString(),
          integrationTypes: [
            ...(draft.spaceInstall ? [SpaceInstall] : []),
            ...(draft.userInstall ? [UserInstall] : []),
          ],
        },
      ),
    onSuccess: (saved) => {
      onBotChange(saved);
      commitBase(pickEditable(saved));
      void queryClient.invalidateQueries({
        queryKey: botInstallQueryKey(bot.applicationId),
      });
      app.toasts.success(t("applications.saved"));
    },
    onError: (error) =>
      app.toasts.error(formatRestError(error, t("applications.error"))),
  });

  useSettingsDraft({
    dirty,
    saving,
    canSave: !saving && (draft.spaceInstall || draft.userInstall),
    onSave: () => save(),
    onReset: reset,
  });

  const setFlag = (flag: PermissionFlag, enabled: boolean) =>
    setDraft((previous) => ({
      ...previous,
      allow: BitField.fromBits(permissionFlags, previous.allow).set(
        flag,
        enabled,
      ).bits,
    }));

  return (
    <>
      <SettingsSection title={t("bot.installationContexts")}>
        <CheckboxRow
          title={t("bot.spaceInstall")}
          description={t("bot.spaceInstallHint")}
          checked={draft.spaceInstall}
          disabled={saving || !draft.userInstall}
          onChange={(spaceInstall) =>
            setDraft((previous) => ({ ...previous, spaceInstall }))
          }
        />
        <CheckboxRow
          title={t("bot.userInstall")}
          description={t("bot.userInstallHint")}
          checked={draft.userInstall}
          disabled={saving || !draft.spaceInstall}
          onChange={(userInstall) =>
            setDraft((previous) => ({ ...previous, userInstall }))
          }
        />
      </SettingsSection>
      <CopyCard
        title={t("bot.link")}
        description={t("bot.linkHint")}
        value={
          draft.spaceInstall
            ? buildBotInviteUrl(bot.applicationId, draft.allow)
            : buildUserInstallUrl(bot.applicationId)
        }
        copyLabel={t("bot.copyLink")}
      />
      {draft.spaceInstall ? (
        <>
          <SettingsCard
            title={t("bot.permissions")}
            description={t("bot.permissionsHint")}
          />
          {spacePermissionGroups.map((group) => (
            <SettingsSection key={group.id} title={tSpace(group.titleKey)}>
              {group.items.map((item) => {
                const flag = item.flag as PermissionFlag;

                return (
                  <CheckboxRow
                    key={flag}
                    title={tSpace(item.labelKey)}
                    checked={selected.has(flag)}
                    disabled={saving}
                    onChange={(checked) => setFlag(flag, checked)}
                  />
                );
              })}
            </SettingsSection>
          ))}
        </>
      ) : null}
    </>
  );
});
