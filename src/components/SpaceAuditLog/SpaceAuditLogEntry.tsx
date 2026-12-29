import { Paper } from "@components/Paper";
import { UserAvatar } from "@components/User/UserAvatar";
import type {
  APISpaceAuditLogChange,
  APISpaceAuditLogEntry,
  APIUser,
} from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import {
  CaretDownIcon,
  ChatsCircleIcon,
  ChatTextIcon,
  CubeIcon,
  GavelIcon,
  GearSixIcon,
  HashIcon,
  type IconProps,
  PaletteIcon,
  PaperPlaneTiltIcon,
  ShieldIcon,
  SmileyIcon,
  UserIcon,
  RobotIcon,
} from "phosphor-react-native";
import { useState, type ComponentType } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Pressable } from "react-native";
import {
  auditCategory,
  auditTone,
  changeKeyLabel,
  describeAuditChange,
  isPermissionKey,
  permissionChanges,
  sentenceKey,
  sentenceValues,
  visibleAuditChanges,
} from "./spaceAuditLogLabels";

interface Props {
  entry: APISpaceAuditLogEntry;
  space: Space | undefined;
  users: Map<string, APIUser>;
}

const categoryIcons: Record<string, ComponentType<IconProps>> = {
  space: GearSixIcon,
  channel: HashIcon,
  thread: ChatsCircleIcon,
  role: ShieldIcon,
  member: UserIcon,
  invite: PaperPlaneTiltIcon,
  expression: SmileyIcon,
  message: ChatTextIcon,
  theme: PaletteIcon,
  bridge: CubeIcon,
  automod: RobotIcon,
};

const bridgeChangeKeys = new Set([
  "settings",
  "server",
  "discord_bind",
  "discord_unbind",
  "voice_bind",
  "voice_unbind",
]);

const BoldText = <Typography level="body-sm" weight="bold" />;

interface ChangeRowProps {
  change: APISpaceAuditLogChange;
  action: string;
  space: Space | undefined;
}

const ChangeRow = ({ change, action, space }: ChangeRowProps) => {
  const { t } = useTranslation("space");
  const label = changeKeyLabel(change.key, t);

  if (isPermissionKey(change.key)) {
    const { added, removed } = permissionChanges(change.old, change.new, t);
    if (added.length === 0 && removed.length === 0) return null;

    return (
      <Box gap={0.25}>
        <Typography level="body-xs" weight="bold">
          {label}
        </Typography>
        {added.length > 0 && (
          <Typography level="body-xs" textColor="muted">
            {t("auditLog.added")}: {added.join(", ")}
          </Typography>
        )}
        {removed.length > 0 && (
          <Typography level="body-xs" textColor="muted">
            {t("auditLog.removed")}: {removed.join(", ")}
          </Typography>
        )}
      </Box>
    );
  }

  const display = describeAuditChange(change, action, space, t);
  if (!display) return null;

  return (
    <Box gap={0.25}>
      <Typography level="body-xs" weight="bold">
        {label}
      </Typography>
      <Typography level="body-xs" textColor="muted">
        {display.kind === "summary" ? (
          display.text
        ) : (
          <>
            {display.old !== undefined && (
              <Typography
                level="body-xs"
                textColor="muted"
                style={
                  display.new !== undefined
                    ? { textDecorationLine: "line-through" }
                    : undefined
                }
              >
                {display.old}
              </Typography>
            )}
            {display.old !== undefined && display.new !== undefined && " → "}
            {display.new}
          </>
        )}
      </Typography>
    </Box>
  );
};

export const SpaceAuditLogEntry = observer(({ entry, space, users }: Props) => {
  const { theme } = useTheme();
  const { t } = useTranslation("space");
  const { t: tChat } = useTranslation("chat");
  const [expanded, setExpanded] = useState(false);

  const actor = entry.actorId ? users.get(entry.actorId) : undefined;
  const values = sentenceValues(entry, {
    space,
    users,
    unknown: t("auditLog.unknown"),
    deletedUser: tChat("deletedUser"),
    automod: t("automod.name"),
  });

  const visibleChanges = visibleAuditChanges(entry, space, t);
  const hasChanges = visibleChanges.length > 0;

  const CategoryIcon =
    entry.action === "member.ban" || entry.action === "member.unban"
      ? GavelIcon
      : (categoryIcons[auditCategory(entry.action)] ?? GearSixIcon);

  const tone = auditTone(entry.action);
  const toneColor =
    tone === "success"
      ? theme.colors.success
      : tone === "danger"
        ? theme.colors.danger
        : theme.typography.colors.muted;

  const bridgeChange = entry.metadata?.change;
  const createdAt = dayjs(entry.createdAt);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      accessibilityHint={
        hasChanges
          ? expanded
            ? t("auditLog.hideChanges")
            : t("auditLog.showChanges")
          : undefined
      }
      onPress={() => setExpanded((open) => !open)}
    >
      <Paper variant="plain" p={3} gap={3} style={{ borderRadius: 10 }}>
        <Box flexDirection="row" alignItems="flex-start" gap={3}>
          {!entry.actorId && auditCategory(entry.action) === "automod" ? (
            <Box
              width={32}
              height={32}
              alignItems="center"
              justifyContent="center"
            >
              <RobotIcon size={22} weight="fill" color={theme.colors.primary} />
            </Box>
          ) : (
            <UserAvatar user={actor} size="sm" />
          )}
          <Box flex={1} minWidth={0} gap={0.5}>
            <Typography level="body-sm">
              <Trans
                t={t}
                i18nKey={`auditLog.actions.${sentenceKey(entry)}`}
                values={values}
                components={{ bold: BoldText }}
              />
            </Typography>
            {typeof bridgeChange === "string" &&
              bridgeChangeKeys.has(bridgeChange) && (
                <Typography level="body-xs" textColor="muted">
                  {t(`auditLog.bridgeChanges.${bridgeChange}`)}
                </Typography>
              )}
            {entry.reason && (
              <Typography level="body-xs" textColor="muted">
                {t("auditLog.reason", { reason: entry.reason })}
              </Typography>
            )}
            <Typography level="body-xs" textColor="muted">
              {expanded
                ? createdAt.format("MMM D, YYYY h:mm A")
                : createdAt.fromNow()}
            </Typography>
          </Box>
          <Box flexDirection="row" alignItems="center" gap={1.5}>
            <CategoryIcon size={16} weight="fill" color={toneColor} />
            {hasChanges && (
              <CaretDownIcon
                size={16}
                color={theme.typography.colors.muted}
                style={{
                  transform: [{ rotate: expanded ? "180deg" : "0deg" }],
                }}
              />
            )}
          </Box>
        </Box>

        {expanded && hasChanges && (
          <Box gap={2} pl={10.5}>
            {visibleChanges.map((change) => (
              <ChangeRow
                key={change.key}
                change={change}
                action={entry.action}
                space={space}
              />
            ))}
          </Box>
        )}
      </Paper>
    </Pressable>
  );
});
