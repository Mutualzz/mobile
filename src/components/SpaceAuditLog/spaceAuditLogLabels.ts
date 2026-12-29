import {
  hasSystemChannelFlag,
  permissionFlags,
  spaceVerificationLevels,
} from "@mutualzz/bitfield";
import {
  ChannelType,
  ExpressionType,
  ForumLayout,
  ForumSortOrder,
  NotificationLevel,
  SpaceEventEntityType,
  SpaceEventStatus,
  type APISpaceAuditLogChange,
  type APISpaceAuditLogEntry,
  type APIUser,
  type SpaceAuditLogValue,
} from "@mutualzz/types";
import type { Space } from "@stores/objects/Space";
import dayjs from "dayjs";
import type { TFunction } from "i18next";

export type AuditTone = "success" | "danger" | "neutral";

const successActions = new Set<string>([
  "channel.create",
  "role.create",
  "member.role_add",
  "member.unban",
  "member.timeout_remove",
  "invite.create",
  "expression.create",
  "message.pin",
  "theme.create",
  "bridge.create",
  "bridge.player_unban",
  "event.create",
  "automod.rule_create",
]);

const dangerActions = new Set<string>([
  "channel.delete",
  "channel.overwrite_delete",
  "role.delete",
  "member.role_remove",
  "member.kick",
  "member.ban",
  "member.timeout",
  "invite.delete",
  "expression.delete",
  "message.delete",
  "message.unpin",
  "theme.delete",
  "bridge.delete",
  "bridge.player_kick",
  "bridge.player_ban",
  "event.delete",
  "automod.rule_delete",
  "automod.block_message",
  "automod.timeout",
]);

export const HIDDEN_CHANGE_KEYS = new Set([
  "emojiId",
  "defaultReactionEmojiId",
  "vanityUses",
]);

const CHANNEL_VALUE_KEYS = new Set([
  "parentId",
  "vanityChannelId",
  "systemChannelId",
  "rulesChannelId",
  "channelId",
]);
const PERMISSION_VALUE_KEYS = new Set(["allow", "deny"]);
const DATE_VALUE_KEYS = new Set([
  "expiresAt",
  "timeoutUntil",
  "startsAt",
  "endsAt",
]);
const EVENT_STATUS_LABEL_KEYS: Record<number, string> = {
  [SpaceEventStatus.Scheduled]: "auditLog.values.eventScheduled",
  [SpaceEventStatus.Active]: "auditLog.values.eventLive",
  [SpaceEventStatus.Completed]: "auditLog.values.eventEnded",
  [SpaceEventStatus.Canceled]: "auditLog.values.eventCanceled",
};
const VERIFICATION_LEVEL_LABEL_KEYS: Record<
  number,
  "none" | "verifiedEmail" | "accountAge" | "memberAge"
> = {
  [spaceVerificationLevels.None]: "none",
  [spaceVerificationLevels.VerifiedEmail]: "verifiedEmail",
  [spaceVerificationLevels.AccountAge]: "accountAge",
  [spaceVerificationLevels.MemberAge]: "memberAge",
};

const SECONDS_VALUE_KEYS = new Set([
  "rateLimitPerUser",
  "defaultThreadRateLimitPerUser",
]);
const MINUTES_VALUE_KEYS = new Set(["autoArchiveMinutes"]);
const SUMMARY_KEYS = new Set([
  "gameIds",
  "appliedTagIds",
  "icon",
  "backgroundImage",
  "wallpaper",
  "themeId",
  "mode",
  "welcomeAuthorId",
  "welcomeMessage",
  "recurrence",
  "image",
  "triggerMetadata",
  "actions",
]);
const ALWAYS_HIDDEN_KEYS = new Set(["position"]);

const channelTypeKeys: Record<number, string> = {
  [ChannelType.Text]: "channels.create.text",
  [ChannelType.Voice]: "channels.create.voice",
  [ChannelType.Category]: "auditLog.values.category",
  [ChannelType.PublicThread]: "auditLog.values.thread",
  [ChannelType.PrivateThread]: "auditLog.values.thread",
  [ChannelType.Forum]: "channels.create.forum",
};

const durationUnits = [
  { unit: "days", seconds: 86400 },
  { unit: "hours", seconds: 3600 },
  { unit: "minutes", seconds: 60 },
  { unit: "seconds", seconds: 1 },
] as const;

const expressionTypeNames: Record<number, string> = {
  [ExpressionType.Emoji]: "emoji",
  [ExpressionType.Sticker]: "sticker",
  [ExpressionType.Sound]: "sound",
};

export const auditTone = (action: string): AuditTone => {
  if (successActions.has(action)) return "success";
  if (dangerActions.has(action)) return "danger";
  return "neutral";
};

export const auditCategory = (action: string) => action.split(".")[0];

export const isPermissionKey = (key: string) => PERMISSION_VALUE_KEYS.has(key);

const metadataString = (entry: APISpaceAuditLogEntry, key: string) => {
  const value = entry.metadata?.[key];
  return typeof value === "string" && value.length > 0 ? value : null;
};

const changeName = (entry: APISpaceAuditLogEntry) => {
  const nameChange = entry.changes.find((change) => change.key === "name");
  const value = nameChange?.new ?? nameChange?.old;
  return typeof value === "string" ? value : null;
};

export const userLabel = (user: APIUser | undefined) =>
  user ? user.globalName || user.username : null;

export const sentenceKey = (entry: APISpaceAuditLogEntry) => {
  const { action, metadata } = entry;

  if (action === "member.voice_update") {
    if (metadata?.movedToChannelId) return "member.voice_move";
    if (metadata?.disconnected) return "member.voice_disconnect";
  }

  if (action === "invite.delete" && metadata?.all) return "invite.delete_all";
  if (action === "channel.delete" && metadata?.thread)
    return "channel.delete_thread";

  if (action.startsWith("expression.")) {
    const typeName =
      expressionTypeNames[Number(metadata?.type)] ??
      expressionTypeNames[ExpressionType.Emoji];
    return `${action}_${typeName}`;
  }

  return action;
};

interface LabelContext {
  space: Space | undefined;
  users: Map<string, APIUser>;
  unknown: string;
  deletedUser: string;
  automod?: string;
}

const channelName = (
  context: LabelContext,
  channelId: string | null | undefined,
) => {
  if (!channelId) return null;
  return (
    context.space?.channels.find((channel) => channel.id === channelId)?.name ??
    null
  );
};

const roleName = (context: LabelContext, roleId: string | null | undefined) =>
  roleId ? (context.space?.roles.get(roleId)?.name ?? null) : null;

export const sentenceValues = (
  entry: APISpaceAuditLogEntry,
  context: LabelContext,
) => {
  const { action, targetId } = entry;
  const category = auditCategory(action);
  const actor =
    !entry.actorId && category === "automod"
      ? (context.automod ?? null)
      : userLabel(entry.actorId ? context.users.get(entry.actorId) : undefined);

  let target: string | null = null;
  let subject: string | null = null;
  let role: string | null = null;
  let channel: string | null = null;

  if (category === "channel" || category === "thread")
    target =
      channelName(context, targetId) ??
      metadataString(entry, "name") ??
      changeName(entry);

  if (category === "role")
    target =
      roleName(context, targetId) ??
      metadataString(entry, "name") ??
      changeName(entry);

  if (category === "member")
    target = userLabel(targetId ? context.users.get(targetId) : undefined);

  if (category === "invite") target = targetId;

  if (category === "expression" || category === "theme")
    target = metadataString(entry, "name") ?? changeName(entry);

  if (category === "message") {
    const authorId = metadataString(entry, "authorId");
    target = userLabel(authorId ? context.users.get(authorId) : undefined);
    channel = channelName(context, metadataString(entry, "channelId"));
  }

  if (category === "bridge")
    target = metadataString(entry, "minecraftName") ?? targetId;

  if (category === "event")
    target = metadataString(entry, "name") ?? changeName(entry);

  if (category === "automod") {
    const ruleName = metadataString(entry, "name") ?? changeName(entry);
    if (action.startsWith("automod.rule_")) target = ruleName;
    else {
      target = userLabel(targetId ? context.users.get(targetId) : undefined);
      subject = ruleName;
      channel = channelName(context, metadataString(entry, "channelId"));
    }
  }

  if (action === "member.role_add" || action === "member.role_remove") {
    const roleId = metadataString(entry, "roleId");
    role = roleName(context, roleId) ?? metadataString(entry, "roleName");
  }

  if (action === "member.voice_update")
    channel = channelName(context, metadataString(entry, "movedToChannelId"));

  if (
    action === "channel.overwrite_update" ||
    action === "channel.overwrite_delete"
  ) {
    const overwriteTargetId = metadataString(entry, "overwriteTargetId");
    subject =
      metadataString(entry, "targetType") === "member"
        ? userLabel(
            overwriteTargetId
              ? context.users.get(overwriteTargetId)
              : undefined,
          )
        : roleName(context, overwriteTargetId);
  }

  const count = Number(entry.metadata?.count ?? 0);

  return {
    actor: actor ?? (entry.actorId ? context.unknown : context.deletedUser),
    target: target ?? context.unknown,
    subject: subject ?? context.unknown,
    role: role ?? context.unknown,
    channel: channel ?? context.unknown,
    count,
  };
};

const humanizeKey = (key: string) =>
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/^./, (letter) => letter.toUpperCase());

export const changeKeyLabel = (key: string, t: TFunction<"space">) =>
  t(`auditLog.changeKeys.${key}`, { defaultValue: humanizeKey(key) });

const MAX_VALUE_LENGTH = 120;

const truncate = (text: string) =>
  text.length > MAX_VALUE_LENGTH
    ? `${text.slice(0, MAX_VALUE_LENGTH - 1)}…`
    : text;

const formatDuration = (totalSeconds: number, t: TFunction<"space">) => {
  if (totalSeconds <= 0) return t("channels.slowmodeOff");
  const match =
    durationUnits.find(({ seconds }) => totalSeconds % seconds === 0) ??
    durationUnits[durationUnits.length - 1];
  return t(`duration.${match.unit}`, {
    ns: "common",
    count: Math.round(totalSeconds / match.seconds),
  });
};

const isComplexValue = (value: SpaceAuditLogValue | undefined) =>
  typeof value === "object" &&
  value !== null &&
  (!Array.isArray(value) ||
    value.some((item) => typeof item === "object" && item !== null));

const formatAuditValue = (
  key: string,
  action: string,
  value: SpaceAuditLogValue | undefined,
  space: Space | undefined,
  t: TFunction<"space">,
): string => {
  if (value === undefined || value === null || value === "")
    return t("auditLog.none");
  if (typeof value === "boolean")
    return value ? t("auditLog.yes") : t("auditLog.no");

  if (key === "type" && typeof value === "number") {
    if (action.startsWith("channel.") && channelTypeKeys[value])
      return t(channelTypeKeys[value]);
  }

  if (key === "type" && action.startsWith("theme.")) {
    if (value === "light") return t("auditLog.values.light");
    if (value === "dark") return t("auditLog.values.dark");
  }

  if (key === "style" && action.startsWith("theme.")) {
    if (value === "normal") return t("colorPicker.solid", { ns: "common" });
    if (value === "gradient")
      return t("colorPicker.gradient", { ns: "common" });
  }

  if (action.startsWith("event.") && typeof value === "number") {
    if (key === "entityType")
      return value === SpaceEventEntityType.Voice
        ? t("events.editor.voiceChannel")
        : t("events.editor.somewhereElse");
    if (key === "status" && EVENT_STATUS_LABEL_KEYS[value])
      return t(EVENT_STATUS_LABEL_KEYS[value]);
  }

  if (key === "defaultSortOrder" && typeof value === "number")
    return value === ForumSortOrder.CreationDate
      ? t("forum.sortCreationDate", { ns: "chat" })
      : t("forum.sortLatestActivity", { ns: "chat" });

  if (key === "defaultLayout" && typeof value === "number")
    return value === ForumLayout.Gallery
      ? t("forum.layoutGallery", { ns: "chat" })
      : t("forum.layoutList", { ns: "chat" });

  if (SECONDS_VALUE_KEYS.has(key) && typeof value === "number")
    return formatDuration(value, t);

  if (MINUTES_VALUE_KEYS.has(key) && typeof value === "number")
    return formatDuration(value * 60, t);

  if (key === "systemChannelFlags" && typeof value === "number") {
    const offLabels = [
      hasSystemChannelFlag(value, "SuppressJoinNotifications") &&
        t("auditLog.values.joinMessagesOff"),
      hasSystemChannelFlag(value, "SuppressJoinNotificationReplies") &&
        t("auditLog.values.waveButtonOff"),
    ].filter((label): label is string => !!label);
    return offLabels.length > 0 ? offLabels.join(", ") : t("auditLog.none");
  }

  if (key === "verificationLevel" && typeof value === "number") {
    const levelKey = VERIFICATION_LEVEL_LABEL_KEYS[value];
    if (levelKey) return t(`safety.levels.${levelKey}.title`);
  }

  if (key === "defaultNotificationLevel" && typeof value === "number")
    return value === NotificationLevel.All
      ? t("defaultNotifications.all")
      : t("defaultNotifications.mentions");

  if (key === "volume" && typeof value === "number" && value <= 1)
    return `${Math.round(value * 100)}%`;

  if (CHANNEL_VALUE_KEYS.has(key) && typeof value === "string")
    return (
      space?.channels.find((channel) => channel.id === value)?.name ?? value
    );

  if (DATE_VALUE_KEYS.has(key) && typeof value === "string")
    return dayjs(value).format("MMM D, YYYY h:mm A");

  if (Array.isArray(value)) {
    if (value.length === 0) return t("auditLog.none");
    return truncate(value.map((item) => String(item)).join(", "));
  }

  return truncate(String(value));
};

export type AuditChangeDisplay =
  | { kind: "summary"; text: string }
  | { kind: "diff"; old?: string; new?: string };

export const describeAuditChange = (
  change: APISpaceAuditLogChange,
  action: string,
  space: Space | undefined,
  t: TFunction<"space">,
): AuditChangeDisplay | null => {
  const { key } = change;
  if (HIDDEN_CHANGE_KEYS.has(key) || ALWAYS_HIDDEN_KEYS.has(key)) return null;
  if (key === "type" && action.startsWith("expression.")) return null;

  const hasOld = change.old !== undefined;
  const hasNew = change.new !== undefined;

  if (
    SUMMARY_KEYS.has(key) ||
    isComplexValue(change.old) ||
    isComplexValue(change.new)
  ) {
    const text =
      hasOld && hasNew
        ? t("auditLog.changed")
        : hasNew
          ? t("auditLog.set")
          : t("auditLog.removed");
    return { kind: "summary", text };
  }

  return {
    kind: "diff",
    old: hasOld
      ? formatAuditValue(key, action, change.old, space, t)
      : undefined,
    new: hasNew
      ? formatAuditValue(key, action, change.new, space, t)
      : undefined,
  };
};

const toBits = (value: SpaceAuditLogValue | undefined) => {
  if (typeof value !== "string" && typeof value !== "number") return 0n;
  try {
    return BigInt(value);
  } catch {
    return 0n;
  }
};

export const permissionChanges = (
  oldValue: SpaceAuditLogValue | undefined,
  newValue: SpaceAuditLogValue | undefined,
  t: TFunction<"space">,
) => {
  const oldBits = toBits(oldValue);
  const newBits = toBits(newValue);
  const added: string[] = [];
  const removed: string[] = [];

  for (const [flag, bit] of Object.entries(permissionFlags)) {
    const hadFlag = (oldBits & bit) === bit;
    const hasFlag = (newBits & bit) === bit;
    if (hadFlag === hasFlag) continue;

    const label = t(`roles.permissions.flags.${flag}.label`, {
      defaultValue: humanizeKey(flag),
    });

    if (hasFlag) added.push(label);
    else removed.push(label);
  }

  return { added, removed };
};

export const visibleAuditChanges = (
  entry: APISpaceAuditLogEntry,
  space: Space | undefined,
  t: TFunction<"space">,
) =>
  entry.changes.filter((change) => {
    if (isPermissionKey(change.key)) {
      const { added, removed } = permissionChanges(change.old, change.new, t);
      return added.length > 0 || removed.length > 0;
    }
    return describeAuditChange(change, entry.action, space, t) !== null;
  });
