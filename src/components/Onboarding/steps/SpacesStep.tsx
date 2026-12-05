import { Button } from "@components/Button";
import { useSpaceCreateSheet } from "@components/Space/SpaceJoinPage";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { DiscordImportSettings } from "@components/UserSettings/DiscordImportSettings";
import {
  SettingsActionRow,
  SettingsSection,
} from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { Typography } from "@mutualzz/ui-native";
import {
  getPendingDiscordImportGuild,
  setPendingDiscordImportGuild,
} from "@utils/discordImportReturn";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { OnboardingStepLayout } from "../OnboardingStepLayout";

export const SpacesStep = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const openCreateSpace = useSpaceCreateSheet();
  const pendingGuildId = getPendingDiscordImportGuild();
  const [importing, setImporting] = useState(() => !!pendingGuildId);
  const [returnedGuildId, setReturnedGuildId] = useState<string | null>(
    pendingGuildId,
  );
  const spaces = app.spaces.positioned;

  useEffect(() => {
    if (!pendingGuildId) return;
    setReturnedGuildId(pendingGuildId);
    setImporting(true);
    setPendingDiscordImportGuild(null);
  }, [pendingGuildId]);

  return (
    <OnboardingStepLayout title={t("onboarding.steps.spaces.title")}>
      {importing ? (
        <View style={styles.group}>
          <DiscordImportSettings embedded returnedGuildId={returnedGuildId} />
          <Button
            size="sm"
            variant="plain"
            style={styles.alignStart}
            onPress={() => {
              setImporting(false);
              setReturnedGuildId(null);
            }}
          >
            {t("onboarding.steps.spaces.closeImport")}
          </Button>
        </View>
      ) : (
        <View style={styles.group}>
          {spaces.length > 0 ? (
            <SettingsSection title={t("onboarding.steps.spaces.yourSpaces")}>
              {spaces.map((space) => (
                <View key={space.id} style={styles.spaceRow}>
                  <SpaceIcon space={space} size={36} />
                  <Typography
                    weight={600}
                    truncate="single"
                    style={styles.flex}
                  >
                    {space.name}
                  </Typography>
                </View>
              ))}
            </SettingsSection>
          ) : null}
          <SettingsSection>
            <SettingsActionRow
              title={t("auth:onboarding.createSpace.title")}
              description={t("onboarding.steps.spaces.createHint")}
              actionLabel={t("onboarding.steps.spaces.create")}
              onPress={() => openCreateSpace({ stayOnPage: true })}
            />
            <SettingsActionRow
              title={t("discordImport.importFromDiscord")}
              description={t("onboarding.steps.spaces.importHint")}
              actionLabel={t("onboarding.steps.spaces.import")}
              onPress={() => setImporting(true)}
            />
          </SettingsSection>
        </View>
      )}
    </OnboardingStepLayout>
  );
});

const styles = StyleSheet.create({
  group: {
    gap: 20,
  },
  spaceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  flex: {
    flex: 1,
  },
  alignStart: {
    alignSelf: "flex-start",
  },
});
