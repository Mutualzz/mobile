import { SheetRow } from "@components/Sheet/SheetRow";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { ChannelType } from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import {
  EyeIcon,
  ListBulletsIcon,
  ListMagnifyingGlassIcon,
} from "phosphor-react-native";
import { useTranslation } from "react-i18next";

export const ChannelFollowRow = observer(
  ({ space, channel }: { space: Space; channel: Channel }) => {
    const app = useAppStore();
    const { t } = useTranslation("space");
    const followed =
      !app.channelFollows.hidesUnfollowed(space.id) ||
      app.channelFollows.isFollowed(space.id, channel);

    return (
      <SheetRow
        label={
          channel.type === ChannelType.Category
            ? t("browseChannels.followCategory")
            : t("browseChannels.follow")
        }
        icon={EyeIcon}
        switchValue={followed}
        onPress={() =>
          app.channelFollows
            .setFollowed(space.id, channel, !followed)
            .catch(() => app.toasts.error(t("browseChannels.saveFailed")))
        }
      />
    );
  },
);

export const ShowAllChannelsRows = observer(({ space }: { space: Space }) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const page = useSheetPage();
  const { navigate } = useAppNavigation();
  const showAll = !app.channelFollows.hidesUnfollowed(space.id);

  const openBrowse = async () => {
    await page.close();
    navigate(`/spaces/browse/${space.id}`);
  };

  return (
    <>
      <SheetRow
        label={t("browseChannels.showAll")}
        icon={ListBulletsIcon}
        switchValue={showAll}
        onPress={() =>
          app.channelFollows
            .setShowAll(space.id, !showAll)
            .catch(() => app.toasts.error(t("browseChannels.saveFailed")))
        }
      />
      <SheetRow
        label={t("browseChannels.title")}
        icon={ListMagnifyingGlassIcon}
        iconWeight="bold"
        onPress={() => void openBrowse()}
      />
    </>
  );
});
