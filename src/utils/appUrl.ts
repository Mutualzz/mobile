import { ApplicationIntegrationType, type Snowflake } from "@mutualzz/types";
import {
  type BotInvite,
  type BotInviteSearch,
  pickBotInviteSearch,
  readBotInvite,
} from "@utils/botInvite";

const APP_URL = "https://mutualzz.com";

const SPACE_PATH = "spaces\\/(\\d+)(?:\\/(\\d+)(?:\\/(\\d+))?)?";
const DM_PATH = "@me\\/(\\d+)\\/(\\d+)";
const POST_PATH = "feed\\/posts\\/(\\d+)";
const CHANGELOG_PATH = "changelogs\\/(\\d+)";
const EVENT_PATH = "events\\/(\\d+)\\/(\\d+)";
const PROFILE_PATH =
  "users\\/((?:[A-Za-z0-9._]|%[0-9A-Fa-f]{2})*(?:[A-Za-z0-9_]|%[0-9A-Fa-f]{2}))\\/?(?:\\?spaceId=(\\d{1,20}))?";
const BOT_INVITE_PATH = "oauth2\\/authorize\\?([A-Za-z0-9._%+=&-]*[A-Za-z0-9])";
const USERNAME_REGEX = /^[A-Za-z0-9._]+$/;

const toUrlSource = (path: string) =>
  `https:\\/\\/mutualzz\\.com\\/${path}\\/?`;
const toUrlRegex = (path: string) => new RegExp(`^${toUrlSource(path)}$`);

const spaceUrlRegex = toUrlRegex(SPACE_PATH);
const dmUrlRegex = toUrlRegex(DM_PATH);
const postUrlRegex = toUrlRegex(POST_PATH);
const changelogUrlRegex = toUrlRegex(CHANGELOG_PATH);
const eventUrlRegex = toUrlRegex(EVENT_PATH);
const profileUrlRegex = toUrlRegex(PROFILE_PATH);
const botInviteUrlRegex = toUrlRegex(BOT_INVITE_PATH);

const APP_URL_SOURCE = toUrlSource(
  `(?:${[
    SPACE_PATH,
    DM_PATH,
    POST_PATH,
    CHANGELOG_PATH,
    EVENT_PATH,
    PROFILE_PATH,
    BOT_INVITE_PATH,
  ].join("|")})`,
).replace(/\((?!\?)/g, "(?:");
const URL_END_SOURCE = "[*_~|]*(?:\\s|$)";

export const APP_URL_IN_TEXT_SOURCE = `${APP_URL_SOURCE}(?=${URL_END_SOURCE})`;
export const appUrlAtEndRegex = new RegExp(`${APP_URL_SOURCE}$`);
export const appUrlFollowRegex = new RegExp(`^${URL_END_SOURCE}`);

export type ParsedAppUrl =
  | {
      type: "channel";
      channelId: Snowflake;
      messageId?: Snowflake;
      isDM: boolean;
    }
  | { type: "space"; spaceId: Snowflake }
  | { type: "post"; postId: Snowflake }
  | { type: "changelog"; changelogId: Snowflake }
  | { type: "event"; spaceId: Snowflake; eventId: Snowflake }
  | { type: "profile"; username: string; spaceId?: Snowflake }
  | { type: "botInvite"; invite: BotInvite; search: BotInviteSearch };

export const buildChannelUrl = (spaceId: Snowflake, channelId: Snowflake) =>
  `${APP_URL}/spaces/${spaceId}/${channelId}`;

export const buildMessageUrl = (
  spaceId: Snowflake | null | undefined,
  channelId: Snowflake,
  messageId: Snowflake,
) =>
  spaceId
    ? `${buildChannelUrl(spaceId, channelId)}/${messageId}`
    : `${APP_URL}/@me/${channelId}/${messageId}`;

export const buildSpaceEventUrl = (spaceId: Snowflake, eventId: Snowflake) =>
  `${APP_URL}/events/${spaceId}/${eventId}`;

export const buildSpaceUrl = (spaceId: Snowflake) =>
  `${APP_URL}/spaces/${spaceId}`;

export const buildPostUrl = (postId: Snowflake) =>
  `${APP_URL}/feed/posts/${postId}`;

export const buildChangelogUrl = (changelogId: Snowflake) =>
  `${APP_URL}/changelogs/${changelogId}`;

export const buildBotInviteUrl = (
  applicationId: Snowflake,
  permissions: bigint,
) =>
  `${APP_URL}/oauth2/authorize?client_id=${applicationId}&scope=bot&permissions=${permissions}`;

export const buildUserInstallUrl = (applicationId: Snowflake) =>
  `${APP_URL}/oauth2/authorize?client_id=${applicationId}&scope=applications.commands&integration_type=${ApplicationIntegrationType.UserInstall}`;

export const buildProfileUrl = (username: string) => {
  const escapedUsername = username
    .toLowerCase()
    .replace(/[._]+$/, (suffix) =>
      suffix.replaceAll(".", "%2E").replaceAll("_", "%5F"),
    );
  return `${APP_URL}/users/${escapedUsername}`;
};

const decodeUsername = (encodedUsername: string) => {
  try {
    const username = decodeURIComponent(encodedUsername);
    return USERNAME_REGEX.test(username) ? username : null;
  } catch {
    return null;
  }
};

export const parseAppUrl = (url: string): ParsedAppUrl | null => {
  const spaceMatch = spaceUrlRegex.exec(url);
  if (spaceMatch) {
    const [, spaceId, channelId, messageId] = spaceMatch;
    return channelId
      ? { type: "channel", channelId, messageId, isDM: false }
      : { type: "space", spaceId };
  }

  const dmMatch = dmUrlRegex.exec(url);
  if (dmMatch)
    return {
      type: "channel",
      channelId: dmMatch[1],
      messageId: dmMatch[2],
      isDM: true,
    };

  const postMatch = postUrlRegex.exec(url);
  if (postMatch) return { type: "post", postId: postMatch[1] };

  const changelogMatch = changelogUrlRegex.exec(url);
  if (changelogMatch)
    return { type: "changelog", changelogId: changelogMatch[1] };

  const eventMatch = eventUrlRegex.exec(url);
  if (eventMatch)
    return { type: "event", spaceId: eventMatch[1], eventId: eventMatch[2] };

  const botInviteMatch = botInviteUrlRegex.exec(url);
  if (botInviteMatch) {
    const search = pickBotInviteSearch(
      Object.fromEntries(new URLSearchParams(botInviteMatch[1]).entries()),
    );
    const invite = readBotInvite(search);
    return invite && { type: "botInvite", invite, search };
  }

  const profileMatch = profileUrlRegex.exec(url);
  const username = profileMatch && decodeUsername(profileMatch[1]);
  return username
    ? { type: "profile", username, spaceId: profileMatch[2] }
    : null;
};
