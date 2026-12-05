import {
  SettingsActionRow,
  SettingsScroll,
  SettingsSection,
  SettingsSelectRow,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import { useAppStore } from "@hooks/useStores";
import { uiDensityLabelKey, type AccountSettingsPatch } from "@mutualzz/client";
import { UI_DENSITY_OPTIONS, type UiDensity } from "@mutualzz/types";
import { applyUiDensity } from "@mutualzz/ui-core";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const AppLayoutSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;
  const openPicker = useSettingsOptionSheet();

  if (!settings) return null;

  const patch = (next: Partial<AccountSettingsPatch>) => {
    settings.patchSettings(next);
    void settings.sync();
  };

  const uiDensityLabel = (value: UiDensity) => t(uiDensityLabelKey(value));

  return (
    <SettingsScroll>
      <SettingsSection>
        <SettingsSelectRow
          title={t("appearance.uiDensity")}
          description={t("appearance.uiDensityDescription")}
          value={uiDensityLabel(settings.uiDensity)}
          onPress={() =>
            openPicker({
              key: "appearance-ui-density",
              title: t("appearance.uiDensity"),
              caption: t("appearance.uiDensityDescription"),
              options: UI_DENSITY_OPTIONS.map((value) => ({
                value,
                label: uiDensityLabel(value),
              })),
              selected: settings.uiDensity,
              onSelect: (value) => {
                const uiDensity = value as UiDensity;
                applyUiDensity(uiDensity);
                patch({ uiDensity });
              },
            })
          }
        />
        <SettingsToggleRow
          title={t("appearance.preferEmbossed")}
          checked={settings.preferEmbossed}
          onChange={() => settings.togglePreferEmbossed()}
        />
        <SettingsToggleRow
          title={t("layout.defaultMemberListVisible")}
          description={t("layout.defaultMemberListVisibleDescription")}
          checked={settings.defaultMemberListVisible}
          onChange={(checked) => {
            patch({ defaultMemberListVisible: checked });
            app.setMemberListVisible(checked);
          }}
        />
      </SettingsSection>

      <SettingsSection>
        <SettingsActionRow
          title={t("layout.resetCollapsedCategories")}
          description={t("layout.resetCollapsedCategoriesDescription")}
          actionLabel={t("layout.resetCollapsedCategoriesAction")}
          onPress={() => app.channels.resetCollapsedCategories()}
        />
        <SettingsActionRow
          title={t("layout.resetSpaceOrder")}
          description={t("layout.resetSpaceOrderDescription")}
          actionLabel={t("layout.resetSpaceOrderAction")}
          onPress={() => settings.resetSpaceOrder()}
        />
      </SettingsSection>
    </SettingsScroll>
  );
});
