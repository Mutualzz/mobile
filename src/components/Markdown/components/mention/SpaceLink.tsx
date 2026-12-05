import { LinkPill } from "@components/Markdown/components/mention/LinkPill";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { useSpaceActions } from "@components/Space/sheet/SpaceActionsPage";
import { useLinkNavigation } from "@hooks/useLinkNavigation";
import { useAppStore } from "@hooks/useStores";
import type { Snowflake } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const SpaceLink = observer(({ spaceId }: { spaceId: Snowflake }) => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const { openSpace } = useLinkNavigation();
  const openSpaceActions = useSpaceActions();
  const space = app.spaces.get(spaceId);
  const label = space?.name ?? t("mentions.channelNoAccess");

  return (
    <LinkPill
      accessibilityLabel={label}
      onOpen={space ? () => void openSpace(spaceId) : undefined}
      onLongPress={space ? () => openSpaceActions(space) : undefined}
    >
      {space ? <SpaceIcon space={space} size={16} /> : null}
      <Typography level="body-sm" textColor={space ? "primary" : "secondary"}>
        {label}
      </Typography>
    </LinkPill>
  );
});
