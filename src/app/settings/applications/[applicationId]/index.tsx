import { ApplicationPage } from "@components/Developers/ApplicationPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { ApplicationIcon } from "@components/UserSettings/ApplicationIcon";
import { SettingsIconTile } from "@components/UserSettings/SettingsIconTile";
import { SettingsIdentityCard } from "@components/UserSettings/SettingsIdentityCard";
import { useAppNavigation } from "@hooks/useAppNavigation";
import type { Href } from "expo-router";
import { DownloadSimpleIcon, InfoIcon, RobotIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

const ICON_SIZE = 44;

const APPLICATION_PAGES = [
  { path: "general", Icon: InfoIcon, labelKey: "developers.general" },
  {
    path: "installation",
    Icon: DownloadSimpleIcon,
    labelKey: "developers.installation",
  },
  { path: "bot", Icon: RobotIcon, labelKey: "bot.title" },
] as const;

export default function ApplicationOverviewScreen() {
  const { t } = useTranslation("settings");
  const { navigate } = useAppNavigation();

  return (
    <ApplicationPage>
      {(application) => (
        <>
          <SettingsIdentityCard
            icon={
              <ApplicationIcon application={application} size={ICON_SIZE} />
            }
            title={application.name}
            subtitle={application.description ?? undefined}
          />
          <SheetSection>
            {APPLICATION_PAGES.map(({ path, Icon, labelKey }) => (
              <SheetRow
                key={path}
                label={t(labelKey)}
                start={<SettingsIconTile Icon={Icon} />}
                caret
                onPress={() =>
                  navigate(
                    `/settings/applications/${application.id}/${path}` as Href,
                  )
                }
              />
            ))}
          </SheetSection>
        </>
      )}
    </ApplicationPage>
  );
}
