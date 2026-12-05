import { Screen } from "@components/Screen/Screen";
import { StaffHeader } from "@components/Staff/StaffHeader";
import { StaffSpaceLookup } from "@components/Staff/lookup/StaffSpaceLookup";
import { StaffUserLookup } from "@components/Staff/lookup/StaffUserLookup";
import { SettingsTabs } from "@components/UserSettings/SettingsField";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { useLocalSearchParams } from "expo-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

type LookupType = "users" | "spaces";

export default observer(function StaffLookupScreen() {
  const { t } = useTranslation("staff");
  const { isStaff } = useRequireStaffAccess();
  const { type } = useLocalSearchParams<{ type?: string }>();
  const [lookupType, setLookupType] = useState<LookupType>(
    type === "spaces" ? "spaces" : "users",
  );

  if (!isStaff) return null;

  return (
    <Screen style={styles.screen}>
      <StaffHeader title={t("nav.lookup")} showBack backHref="/staff" />
      <View style={styles.tabs}>
        <SettingsTabs
          tabs={[
            { id: "users", label: t("nav.users") },
            { id: "spaces", label: t("nav.spaces") },
          ]}
          value={lookupType}
          onChange={(id) => setLookupType(id as LookupType)}
        />
      </View>
      {lookupType === "users" ? <StaffUserLookup /> : <StaffSpaceLookup />}
    </Screen>
  );
});

const styles = StyleSheet.create({
  screen: {
    flexDirection: "column",
  },
  tabs: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
});
