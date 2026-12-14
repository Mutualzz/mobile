import { Screen } from "@components/Screen/Screen";
import {
  spaceSettingsHref,
  SpaceSettingsNavContent,
} from "@components/Space/sheet/SpaceSettingsNavContent";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { SpaceSettingsHeader } from "@components/SpaceSettings/SpaceSettingsHeader";
import {
  getVisibleSpaceSettingsCategories,
  type SpaceSettingsPage,
} from "@components/SpaceSettings/spaceSettingsPages";
import { SettingsIdentityCard } from "@components/UserSettings/SettingsIdentityCard";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useRequireSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

const IDENTITY_ICON_SIZE = 44;

const SpaceSettingsIndex = () => {
  const { t } = useTranslation("space");
  const { navigate } = useAppNavigation();
  const { space, spaceId } = useRequireSpaceSettingsAccess();

  if (!space || !spaceId) return null;

  const onNavigate = (page: SpaceSettingsPage) => {
    navigate(spaceSettingsHref(spaceId, page));
  };

  const me = space.members.me;
  const canOpenProfile = me
    ? getVisibleSpaceSettingsCategories(me).some((category) =>
        category.pages.some((page) => page.label === "overview"),
      )
    : false;

  return (
    <Screen style={{ flex: 1 }}>
      <SpaceSettingsHeader title={t("chrome.spaceSettings")} showBack />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: 32,
          gap: 16,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <SettingsIdentityCard
          icon={<SpaceIcon space={space} size={IDENTITY_ICON_SIZE} />}
          title={space.name}
          onPress={canOpenProfile ? () => onNavigate("overview") : undefined}
        />
        <SpaceSettingsNavContent space={space} tiles onNavigate={onNavigate} />
      </ScrollView>
    </Screen>
  );
};

export default observer(SpaceSettingsIndex);
