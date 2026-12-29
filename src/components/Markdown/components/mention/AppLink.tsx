import { BotInviteLink } from "@components/Markdown/components/mention/BotInviteLink";
import { ChangelogLink } from "@components/Markdown/components/mention/ChangelogLink";
import { ChannelLink } from "@components/Markdown/components/mention/ChannelLink";
import { EventLink } from "@components/Markdown/components/mention/EventLink";
import { PostLink } from "@components/Markdown/components/mention/PostLink";
import { ProfileLink } from "@components/Markdown/components/mention/ProfileLink";
import { SpaceLink } from "@components/Markdown/components/mention/SpaceLink";
import type { ParsedAppUrl } from "@utils/appUrl";

export const AppLink = ({ link }: { link: ParsedAppUrl }) => {
  switch (link.type) {
    case "channel":
      return (
        <ChannelLink
          channelId={link.channelId}
          messageId={link.messageId}
          isDM={link.isDM}
        />
      );
    case "space":
      return <SpaceLink spaceId={link.spaceId} />;
    case "post":
      return <PostLink postId={link.postId} />;
    case "changelog":
      return <ChangelogLink changelogId={link.changelogId} />;
    case "event":
      return <EventLink spaceId={link.spaceId} eventId={link.eventId} />;
    case "profile":
      return <ProfileLink username={link.username} spaceId={link.spaceId} />;
    case "botInvite":
      return <BotInviteLink invite={link.invite} search={link.search} />;
  }
};
