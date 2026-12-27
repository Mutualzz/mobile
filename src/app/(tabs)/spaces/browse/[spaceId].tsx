import { BrowseChannels } from "@components/Channel/BrowseChannels";
import { Screen } from "@components/Screen/Screen";
import { useSpaceOnboarding } from "@components/SpaceOnboarding/useSpaceOnboarding";
import { SpaceSettingsHeader } from "@components/SpaceSettings/SpaceSettingsHeader";
import { useAppStore } from "@hooks/useStores";
import { useSwipeBackChrome } from "@hooks/useSwipeBackChrome";
import { Box } from "@mutualzz/ui-native";
import { useLocalSearchParams } from "expo-router";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const BrowseChannelsRoute = () => {
  useSwipeBackChrome();
  const app = useAppStore();
  const { t } = useTranslation("space");
  const { spaceId } = useLocalSearchParams<{ spaceId: string }>();
  const space = spaceId ? app.spaces.get(spaceId) : undefined;
  const { data: onboarding } = useSpaceOnboarding(spaceId ?? "", !!spaceId);
  const customizable = !!onboarding?.enabled && onboarding.prompts.length > 0;
  if (!space) return null;

  return (
    <Screen style={{ flexDirection: "column", minWidth: 0 }}>
      <SpaceSettingsHeader
        title={
          customizable ? t("channelsRoles.title") : t("browseChannels.title")
        }
        showBack
      />
      <Box flex={1} minWidth={0}>
        <BrowseChannels space={space} />
      </Box>
    </Screen>
  );
};

export default observer(BrowseChannelsRoute);
