import {
  SettingsRadioRow,
  SettingsScroll,
  SettingsSection,
} from "@components/UserSettings/SettingsField";
import { SettingsDraft } from "@contexts/SettingsDrafts.context";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import { spaceVerificationLevels } from "@mutualzz/bitfield";
import type { APISpace } from "@mutualzz/types";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  space: Space;
}

const VERIFICATION_LEVEL_KEYS = [
  { level: spaceVerificationLevels.None, key: "none" },
  { level: spaceVerificationLevels.VerifiedEmail, key: "verifiedEmail" },
  { level: spaceVerificationLevels.AccountAge, key: "accountAge" },
  { level: spaceVerificationLevels.MemberAge, key: "memberAge" },
] as const;

export const SpaceSafetySettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const [verificationLevel, setVerificationLevel] = useState(
    space.verificationLevel,
  );

  const { mutate: saveSafety, isPending: saving } = useMutation({
    mutationFn: () =>
      app.rest.patch<APISpace, { verificationLevel: number }>(
        `/spaces/${space.id}`,
        { verificationLevel },
      ),
    onSuccess: (updated) => {
      space.update(updated);
      setVerificationLevel(updated.verificationLevel ?? 0);
      app.toasts.success(t("profile.updatedSuccess"));
    },
    onError: (error) =>
      app.toasts.error(formatRestError(error, t("profile.genericError"))),
  });

  return (
    <SettingsScroll>
      <SettingsSection
        title={t("safety.verificationLevel")}
        description={t("safety.verificationLevelDescription")}
      >
        {VERIFICATION_LEVEL_KEYS.map(({ level, key }) => (
          <SettingsRadioRow
            key={level}
            title={t(`safety.levels.${key}.title`)}
            description={t(`safety.levels.${key}.description`)}
            selected={verificationLevel === level}
            disabled={saving}
            onSelect={() => setVerificationLevel(level)}
          />
        ))}
      </SettingsSection>

      <SettingsDraft
        dirty={verificationLevel !== space.verificationLevel}
        saving={saving}
        onSave={() => saveSafety()}
        onReset={() => setVerificationLevel(space.verificationLevel)}
      />
    </SettingsScroll>
  );
});
