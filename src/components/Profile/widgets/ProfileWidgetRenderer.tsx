import { ProfileActivityWidgetView } from "@components/Profile/widgets/blocks/ProfileActivityWidgetView";
import { ProfileNowPlayingWidgetView } from "@components/Profile/widgets/blocks/ProfileNowPlayingWidgetView";
import { ProfileCountdownWidgetView } from "@components/Profile/widgets/blocks/ProfileCountdownWidgetView";
import { ProfileConnectionsWidgetView } from "@components/Profile/widgets/blocks/ProfileConnectionsWidgetView";
import { ProfileDividerWidgetView } from "@components/Profile/widgets/blocks/ProfileDividerWidgetView";
import { ProfileEmbedWidgetView } from "@components/Profile/widgets/blocks/ProfileEmbedWidgetView";
import { ProfileGalleryWidgetView } from "@components/Profile/widgets/blocks/ProfileGalleryWidgetView";
import { ProfileDrawWidgetView } from "@components/Profile/widgets/blocks/ProfileDrawWidgetView";
import { ProfileHeaderWidgetView } from "@components/Profile/widgets/blocks/ProfileHeaderWidgetView";
import { ProfileImageWidgetView } from "@components/Profile/widgets/blocks/ProfileImageWidgetView";
import { ProfileLinksWidgetView } from "@components/Profile/widgets/blocks/ProfileLinksWidgetView";
import { ProfileMusicWidgetView } from "@components/Profile/widgets/blocks/ProfileMusicWidgetView";
import { ProfileSpotifyMusicWidgetView } from "@components/Profile/widgets/blocks/ProfileSpotifyMusicWidgetView";
import { ProfileMutualWidgetView } from "@components/Profile/widgets/blocks/ProfileMutualWidgetView";
import { ProfileQuoteWidgetView } from "@components/Profile/widgets/blocks/ProfileQuoteWidgetView";
import { ProfileRolesWidgetView } from "@components/Profile/widgets/blocks/ProfileRolesWidgetView";
import { ProfileStickerWidgetView } from "@components/Profile/widgets/blocks/ProfileStickerWidgetView";
import type { AccountStore } from "@stores/Account.store";
import type { User } from "@stores/objects/User";
import type { UserProfile } from "@stores/objects/UserProfile";
import type { APIMobileProfileBlock } from "@mutualzz/types";
import { clampWidgetSize } from "./profileWidget.constants";
import { ProfileTextWidgetView } from "./blocks/ProfileTextWidgetView";

interface Props {
  block: APIMobileProfileBlock;
  profile: UserProfile;
  user: User | AccountStore;
  interactive?: boolean;
}

export function ProfileWidgetRenderer({
  block,
  profile,
  user,
  interactive = true,
}: Props) {
  const size = clampWidgetSize(block.type, block.size);

  switch (block.type) {
    case "header":
      return (
        <ProfileHeaderWidgetView
          block={block}
          size={size}
          profile={profile}
          user={user}
        />
      );
    case "text":
      return (
        <ProfileTextWidgetView block={block} size={size} ownerId={user.id} />
      );
    case "image":
      return <ProfileImageWidgetView block={block} profile={profile} />;
    case "sticker":
      return <ProfileStickerWidgetView block={block} />;
    case "music":
      if (
        block.spotifyUrl &&
        !block.audioHash &&
        !block.track &&
        !block.youtubeUrl
      )
        return (
          <ProfileSpotifyMusicWidgetView
            block={block}
            interactive={interactive}
          />
        );
      return (
        <ProfileMusicWidgetView block={block} size={size} profile={profile} />
      );
    case "links":
      return <ProfileLinksWidgetView block={block} size={size} />;
    case "activity":
      return (
        <ProfileActivityWidgetView block={block} size={size} userId={user.id} />
      );
    case "roles":
      return (
        <ProfileRolesWidgetView block={block} size={size} userId={user.id} />
      );
    case "connections":
      return (
        <ProfileConnectionsWidgetView
          block={block}
          size={size}
          userId={user.id}
        />
      );
    case "mutual":
      return (
        <ProfileMutualWidgetView block={block} size={size} userId={user.id} />
      );
    case "divider":
      return <ProfileDividerWidgetView block={block} size={size} />;
    case "quote":
      return (
        <ProfileQuoteWidgetView block={block} size={size} ownerId={user.id} />
      );
    case "draw":
      return <ProfileDrawWidgetView block={block} />;
    case "countdown":
      return <ProfileCountdownWidgetView block={block} size={size} />;
    case "nowPlaying":
      return (
        <ProfileNowPlayingWidgetView
          block={block}
          size={size}
          userId={user.id}
        />
      );
    case "embed":
      return <ProfileEmbedWidgetView block={block} interactive={interactive} />;
    case "gallery":
      return <ProfileGalleryWidgetView block={block} profile={profile} />;
    default:
      return null;
  }
}
