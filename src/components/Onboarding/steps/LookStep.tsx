import { ThemeList } from "@components/Theme/ThemeList";
import { useAppStore } from "@hooks/useStores";
import { baseDarkTheme, baseLightTheme } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import type { Theme as StoreTheme } from "@stores/objects/Theme";
import { Theme } from "@stores/objects/Theme";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "react-native";
import { OnboardingStepLayout } from "../OnboardingStepLayout";

export const LookStep = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { theme: currentTheme, changeTheme, type: currentType } = useTheme();
  const prefersDark = useColorScheme() === "dark";
  const settings = app.settings;
  const systemTheme = prefersDark ? baseDarkTheme : baseLightTheme;

  const selectTheme = (theme: StoreTheme) => {
    if (!settings) return;
    if (currentType && theme.id === currentTheme.id) return;
    changeTheme(Theme.toEmotion(theme));
    settings.setCurrentTheme(theme.id);
    app.themes.setCurrentTheme(theme.id);
    app.themes.setCurrentType(theme.type);
  };

  const syncWithSystem = () => {
    if (!settings || !currentType) return;
    changeTheme(null);
    settings.setCurrentTheme(null);
    app.themes.setCurrentTheme(null);
    app.themes.setCurrentType(null);
  };

  return (
    <OnboardingStepLayout title={t("onboarding.steps.look.title")}>
      {settings ? (
        <ThemeList
          selectedId={currentType ? currentTheme.id : null}
          onSelect={selectTheme}
          noneLabel={t("appearance.syncWithSystem")}
          noneTheme={systemTheme}
          onSelectNone={syncWithSystem}
        />
      ) : null}
    </OnboardingStepLayout>
  );
});
