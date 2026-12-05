import { SpacePartnerSection } from "@components/SpaceSettings/SpacePartnerSection";
import { SpaceProfileSettings } from "@components/SpaceSettings/SpaceProfileSettings";
import { SpaceSettingsScreen } from "@components/SpaceSettings/SpaceSettingsScreen";
import { useRequireSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { useAppStore } from "@hooks/useStores";
import { spacePageTitleKeys } from "@mutualzz/i18n";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

const SpaceProfileSettingsPage = () => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const { space } = useRequireSpaceSettingsAccess();
  if (!space) return null;

  return (
    <SpaceSettingsScreen title={t(spacePageTitleKeys.profile)}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <SpaceProfileSettings space={space} />
        {space.ownerId === app.account?.id ? (
          <View style={{ paddingHorizontal: 12, paddingTop: 8 }}>
            <SpacePartnerSection space={space} />
          </View>
        ) : null}
      </ScrollView>
    </SpaceSettingsScreen>
  );
};

export default observer(SpaceProfileSettingsPage);
