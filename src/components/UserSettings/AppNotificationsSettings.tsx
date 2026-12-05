import {
  SettingsScroll,
  SettingsSection,
  SettingsStackSection,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import { IconButton } from "@components/IconButton";
import { useAppStore } from "@hooks/useStores";
import { SOUND_TOGGLE_IDS } from "@stores/Sound.store";
import { SpeakerHighIcon } from "phosphor-react-native";
import { Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const AppNotificationsSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;

  if (!settings) return null;

  const sync = () => {
    void settings.sync();
  };

  return (
    <SettingsScroll>
      <SettingsStackSection title={t("nav.alerts")} first>
        <SettingsSection
          title={t("notifications.pushTitle")}
          description={t("notifications.pushDescriptionMobile")}
        >
          <SettingsToggleRow
            title={t("notifications.enablePush")}
            checked={settings.pushEnabled}
            onChange={(checked) => {
              settings.setPushEnabled(checked);
              sync();
            }}
          />
          <SettingsToggleRow
            title={t("notifications.directMessages")}
            description={t("notifications.directMessagesDescription")}
            checked={settings.pushDirectMessages}
            disabled={!settings.pushEnabled}
            onChange={(checked) => {
              settings.setPushDirectMessages(checked);
              sync();
            }}
          />
          <SettingsToggleRow
            title={t("notifications.mentions")}
            description={t("notifications.mentionsDescription")}
            checked={settings.pushMentions}
            disabled={!settings.pushEnabled}
            onChange={(checked) => {
              settings.setPushMentions(checked);
              sync();
            }}
          />
        </SettingsSection>
        <Typography level="body-sm" textColor="muted">
          {t("notifications.dndSuppressNote")}
        </Typography>
      </SettingsStackSection>
      <SettingsStackSection
        title={t("notifications.soundsTitle")}
        description={t("notifications.soundsDescription")}
      >
        <SettingsSection>
          <SettingsToggleRow
            title={t("notifications.soundsEnable")}
            checked={app.sounds.enabled}
            onChange={(checked) => app.sounds.setEnabled(checked)}
          />
          {SOUND_TOGGLE_IDS.map((soundId) => (
            <SettingsToggleRow
              key={soundId}
              title={t(`notifications.sounds.${soundId}`)}
              checked={app.sounds.isToggleEnabled(soundId)}
              disabled={!app.sounds.enabled}
              onChange={(checked) => app.sounds.setToggle(soundId, checked)}
              beforeSwitch={
                <IconButton
                  size="sm"
                  variant="plain"
                  accessibilityLabel={t("notifications.soundsPreview")}
                  disabled={!app.sounds.enabled}
                  onPress={() => app.sounds.preview(soundId)}
                >
                  <SpeakerHighIcon size={18} weight="fill" />
                </IconButton>
              }
            />
          ))}
          <Typography level="body-sm" textColor="muted">
            {t("notifications.soundsDndNote")}
          </Typography>
        </SettingsSection>
      </SettingsStackSection>
    </SettingsScroll>
  );
});
