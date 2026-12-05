import { SpaceChannelsSettings } from "@components/SpaceSettings/SpaceChannelsSettings";
import { SpaceSettingsScreen } from "@components/SpaceSettings/SpaceSettingsScreen";
import { useSpaceFromRoute } from "@hooks/useSpaceFromRoute";
import { useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

const SpaceChannelReorderPage = () => {
  const { t } = useTranslation("chat");
  const router = useRouter();
  const { space, spaceId } = useSpaceFromRoute();
  const canManageChannels =
    space?.members.me?.hasPermission("ManageChannels") ?? false;

  useEffect(() => {
    if (!spaceId) return;
    if (!space || !canManageChannels) router.back();
  }, [spaceId, space, canManageChannels, router]);

  if (!space || !canManageChannels) return null;

  return (
    <SpaceSettingsScreen
      title={t("contextMenu.reorderChannels")}
      contentStyle={{ flex: 1 }}
    >
      <SpaceChannelsSettings space={space} />
    </SpaceSettingsScreen>
  );
};

export default observer(SpaceChannelReorderPage);
