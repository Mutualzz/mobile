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
import type { APIApplicationBot } from "@mutualzz/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { buildBotInviteUrl } from "@utils/appUrl";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  bot: APIApplicationBot;
  onBotChange: (bot: APIApplicationBot) => void;
}

const pickEditable = (bot: APIApplicationBot) => ({
  allow: BigInt(bot.defaultPermissions),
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
        { defaultPermissions: draft.allow.toString() },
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
    canSave: !saving,
    onSave: () => save(),
    onReset: reset,
  });

  const setFlag = (flag: PermissionFlag, enabled: boolean) =>
    setDraft(({ allow }) => ({
      allow: BitField.fromBits(permissionFlags, allow).set(flag, enabled).bits,
    }));

  return (
    <>
      <CopyCard
        title={t("bot.link")}
        description={t("bot.linkHint")}
        value={buildBotInviteUrl(bot.applicationId, draft.allow)}
        copyLabel={t("bot.copyLink")}
      />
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
  );
});
