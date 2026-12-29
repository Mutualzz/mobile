import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { getName } from "@components/Commands/commandNames";
import { IconButton } from "@components/IconButton";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { AddTargetPage } from "@components/Permissions/AddTargetPage";
import { DirtyDot } from "@components/Permissions/DirtyDot";
import { PermissionStateButton } from "@components/Permissions/PermissionStateButton";
import { RoleName } from "@components/Role/RoleName";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import {
  OnboardingItemPicker,
  onboardingChannelItems,
} from "@components/SpaceSettings/onboarding/OnboardingItemPicker";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { hasAll, permissionFlags } from "@mutualzz/bitfield";
import { formatRestError, makeOverwriteKey } from "@mutualzz/client";
import {
  type APIApplicationCommand,
  type APISpaceBotCommands,
  ApplicationCommandType,
  CommandPermissionType,
  MAX_COMMAND_PERMISSIONS,
  type Snowflake,
} from "@mutualzz/types";
import {
  Box,
  CircularProgress,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import {
  ChatIcon,
  CheckIcon,
  HashIcon,
  type IconProps,
  PlusIcon,
  ShieldIcon,
  TerminalIcon,
  TrashIcon,
  UserIcon,
  XIcon,
} from "phosphor-react-native";
import { type ComponentType, useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BotCommandPermissionDrafts } from "./botCommandPermissionDrafts";
import {
  ALL_COMMANDS,
  findPermission,
  isEveryTarget,
  type PermissionTarget,
  spaceBotCommandsKey,
} from "./botCommandPermissions.utils";

const ROW_ICON_SIZE = 20;
const TARGET_AVATAR_SIZE = 24;

const COMMAND_ICONS: Record<
  ApplicationCommandType,
  ComponentType<IconProps>
> = {
  [ApplicationCommandType.Slash]: TerminalIcon,
  [ApplicationCommandType.User]: UserIcon,
  [ApplicationCommandType.Message]: ChatIcon,
};

const commandLabel = (command: APIApplicationCommand) =>
  command.type === ApplicationCommandType.Slash
    ? `/${getName(command)}`
    : getName(command);

interface DraftsProps {
  drafts: BotCommandPermissionDrafts;
}

const SaveFooter = observer(({ drafts }: DraftsProps) => {
  const { t } = useTranslation(["space", "common"]);
  const app = useAppStore();
  const page = useSheetPage();

  const save = async () => {
    try {
      await drafts.save();
    } catch (error) {
      app.toasts.error(formatRestError(error, t("profile.genericError")));
      return;
    }
    await page.close();
    app.toasts.success(t("bots.commandPermissions.saved"));
  };

  return (
    <SheetFooter
      label={t("common:save")}
      pending={drafts.saving}
      onPress={() => void save()}
    />
  );
});

interface TargetRowProps extends DraftsProps {
  commandKey: string;
  target: PermissionTarget;
  disabled: boolean;
}

const TargetRow = observer(
  ({ drafts, commandKey, target, disabled }: TargetRowProps) => {
    const { t } = useTranslation("space");
    const { theme } = useTheme();
    const { space } = drafts;
    const { type, targetId } = target;
    const isEvery = isEveryTarget(target, space.id);
    const allow = findPermission(drafts.permissions(commandKey), target)?.allow;

    const role =
      type === CommandPermissionType.Role
        ? space.roles.get(targetId)
        : undefined;
    const member =
      type === CommandPermissionType.Member
        ? space.members.get(targetId)
        : undefined;
    const channel =
      type === CommandPermissionType.Channel
        ? space.channels.find(({ id }) => id === targetId)
        : undefined;

    const label =
      type === CommandPermissionType.Channel
        ? isEvery
          ? t("bots.commandPermissions.allChannels")
          : markdownToPlainText(channel?.name ?? targetId)
        : (member?.displayName ?? markdownToPlainText(role?.name ?? targetId));

    const change = (next: boolean) => {
      if (allow !== next) drafts.change(commandKey, target, next);
      else if (isEvery) drafts.change(commandKey, target, null);
    };

    const renderStart = () => {
      if (type === CommandPermissionType.Role)
        return (
          <ShieldIcon
            size={ROW_ICON_SIZE}
            weight="fill"
            color={role?.color || theme.colors.info}
          />
        );
      if (type === CommandPermissionType.Member)
        return <UserAvatar user={member?.user} size={TARGET_AVATAR_SIZE} />;
      return channel ? (
        <ChannelInlineIcon channel={channel} size={ROW_ICON_SIZE} />
      ) : (
        <HashIcon
          size={ROW_ICON_SIZE}
          color={theme.typography.colors.primary}
        />
      );
    };

    const renderLabel = () => {
      if (role) return <RoleName name={role.name} spaceId={space.id} />;
      if (channel)
        return (
          <ChannelName name={channel.name} spaceId={space.id} level="body-md" />
        );
      return undefined;
    };

    return (
      <SheetRow
        label={label}
        labelNode={renderLabel()}
        start={renderStart()}
        end={
          <Box flexDirection="row" alignItems="center" gap={1.5}>
            <PermissionStateButton
              state="allow"
              active={allow === true}
              Icon={CheckIcon}
              accessibilityLabel={`${t("bots.commandPermissions.allow")}, ${label}`}
              disabled={disabled}
              onPress={() => change(true)}
            />
            <PermissionStateButton
              state="deny"
              active={allow === false}
              Icon={XIcon}
              accessibilityLabel={`${t("bots.commandPermissions.deny")}, ${label}`}
              disabled={disabled}
              onPress={() => change(false)}
            />
            {isEvery ? null : (
              <IconButton
                size="sm"
                variant="plain"
                color="danger"
                accessibilityLabel={`${t("bots.commandPermissions.remove")}, ${label}`}
                disabled={disabled}
                onPress={() => drafts.change(commandKey, target, null)}
              >
                <TrashIcon weight="fill" />
              </IconButton>
            )}
          </Box>
        }
      />
    );
  },
);

interface CommandPageProps extends DraftsProps {
  commandKey: string;
}

const CommandPermissionsPage = observer(
  ({ drafts, commandKey }: CommandPageProps) => {
    const { t } = useTranslation("space");
    const page = useSheetPage();
    const { space, saving } = drafts;
    const command = drafts.data?.commands.find(({ id }) => id === commandKey);
    const permissions = drafts.permissions(commandKey);

    const neededBits = BigInt(command?.defaultPermissions ?? 0);
    const neededLabels = Object.entries(permissionFlags)
      .filter(([, bit]) => (neededBits & bit) === bit)
      .map(([flag]) =>
        t(`roles.permissions.flags.${flag}.label`, { defaultValue: flag }),
      );
    const canEdit = hasAll(
      space.members.me?.basePermissions.bits ?? 0n,
      neededBits,
    );
    const canAdd =
      canEdit && !saving && permissions.length < MAX_COMMAND_PERMISSIONS;

    const listed = permissions.filter(
      (permission) => !isEveryTarget(permission, space.id),
    );
    const memberTargets: PermissionTarget[] = [
      { type: CommandPermissionType.Role, targetId: space.id },
      ...listed.filter(({ type }) => type !== CommandPermissionType.Channel),
    ];
    const channelTargets: PermissionTarget[] = [
      { type: CommandPermissionType.Channel, targetId: space.id },
      ...listed.filter(({ type }) => type === CommandPermissionType.Channel),
    ];

    const targetRow = ({ type, targetId }: PermissionTarget) => (
      <TargetRow
        key={`${type}:${targetId}`}
        drafts={drafts}
        commandKey={commandKey}
        target={{ type, targetId }}
        disabled={!canEdit || saving}
      />
    );

    const openAddTarget = () =>
      page.push(
        <AddCommandTargetPage
          drafts={drafts}
          commandKey={commandKey}
          existing={memberTargets}
        />,
        {
          key: `bot-command-target-${commandKey}`,
          title: t("channels.permissions.addTargets"),
          subtitle: t("channels.permissions.selectTargetHint"),
          size: "tall",
        },
      );

    return (
      <SheetPage
        footer={drafts.isDirty ? <SaveFooter drafts={drafts} /> : undefined}
      >
        <SheetSections>
          <Box gap={1} px={1}>
            <Typography level="body-sm" textColor="muted">
              {command
                ? t("bots.commandPermissions.commandHint")
                : t("bots.commandPermissions.allCommandsHint")}
            </Typography>
            {neededLabels.length > 0 ? (
              <Typography level="body-sm" textColor="muted">
                {t("bots.commandPermissions.needs", {
                  permissions: neededLabels.join(", "),
                })}
              </Typography>
            ) : null}
            {canEdit ? null : (
              <Typography level="body-sm" variant="plain" color="warning">
                {t("bots.commandPermissions.missingPermissions")}
              </Typography>
            )}
          </Box>

          <SheetSection label={t("bots.commandPermissions.rolesAndMembers")}>
            {memberTargets.map(targetRow)}
            {canAdd ? (
              <SheetRow
                label={t("channels.permissions.addTargets")}
                icon={PlusIcon}
                iconWeight="bold"
                onPress={openAddTarget}
              />
            ) : null}
          </SheetSection>

          <SheetSection label={t("bots.commandPermissions.channels")}>
            {channelTargets.map(targetRow)}
          </SheetSection>
          {canAdd ? (
            <OnboardingItemPicker
              pickerKey={`bot-command-channel-${commandKey}`}
              items={onboardingChannelItems(space, "").filter(
                (item) =>
                  !item.header &&
                  !channelTargets.some(({ targetId }) => targetId === item.id),
              )}
              selected={[]}
              max={1}
              addLabel={t("automod.editor.addChannel")}
              searchPlaceholder={t("automod.editor.searchChannels")}
              emptyLabel={t("automod.editor.noMatches")}
              onChange={([targetId]) =>
                drafts.change(
                  commandKey,
                  { type: CommandPermissionType.Channel, targetId },
                  true,
                )
              }
            />
          ) : null}
        </SheetSections>
      </SheetPage>
    );
  },
);

const AddCommandTargetPage = ({
  drafts,
  commandKey,
  existing,
}: CommandPageProps & { existing: PermissionTarget[] }) => {
  const page = useSheetPage();
  const { space } = drafts;

  return (
    <AddTargetPage
      space={space}
      existingKeys={
        new Set([
          makeOverwriteKey(space.ownerId, "member"),
          ...existing.map(({ type, targetId }) =>
            makeOverwriteKey(
              targetId,
              type === CommandPermissionType.Role ? "role" : "member",
            ),
          ),
        ])
      }
      onPick={(targetId, kind) => {
        drafts.change(
          commandKey,
          {
            type:
              kind === "role"
                ? CommandPermissionType.Role
                : CommandPermissionType.Member,
            targetId,
          },
          true,
        );
        page.pop();
      }}
    />
  );
};

interface BotProps {
  space: Space;
  applicationId: Snowflake;
  botName: string;
}

const BotCommandsPage = observer(
  ({ space, applicationId, botName }: BotProps) => {
    const { t, i18n } = useTranslation("space");
    const app = useAppStore();
    const { push, setUnsaved } = useSheetPage();
    const [drafts] = useState(
      () => new BotCommandPermissionDrafts(app, space, applicationId),
    );
    const { isDirty } = drafts;

    const { data, isError } = useQuery({
      queryKey: [
        ...spaceBotCommandsKey(space.id, applicationId),
        i18n.language,
      ],
      queryFn: () =>
        app.rest.get<APISpaceBotCommands>(
          `/spaces/${space.id}/bots/${applicationId}/commands`,
          { locale: i18n.language },
        ),
      staleTime: 0,
    });

    useEffect(() => {
      if (data) drafts.setData(data);
    }, [data, drafts]);

    useEffect(() => {
      setUnsaved(isDirty);
    }, [isDirty, setUnsaved]);

    const openCommand = (commandKey: string, title: string) =>
      push(<CommandPermissionsPage drafts={drafts} commandKey={commandKey} />, {
        key: `bot-command-${applicationId}-${commandKey}`,
        title,
        size: "tall",
      });

    const allCommandsLabel = t("bots.commandPermissions.allCommands");

    const renderCommands = () => {
      if (!data)
        return isError ? (
          <Typography level="body-sm" variant="plain" color="danger">
            {t("bots.commandPermissions.loadError")}
          </Typography>
        ) : (
          <Box alignItems="center" py={6}>
            <CircularProgress size="sm" />
          </Box>
        );

      if (data.commands.length === 0)
        return (
          <Box py={6}>
            <Typography textColor="muted" style={{ textAlign: "center" }}>
              {t("bots.commandPermissions.noCommands")}
            </Typography>
          </Box>
        );

      return (
        <>
          <SheetSection>
            <SheetRow
              label={allCommandsLabel}
              end={
                drafts.dirtyKeys.includes(ALL_COMMANDS) ? (
                  <DirtyDot />
                ) : undefined
              }
              caret
              onPress={() => openCommand(ALL_COMMANDS, allCommandsLabel)}
            />
          </SheetSection>
          <SheetSection>
            {data.commands.map((command) => (
              <CommandRow
                key={command.id}
                command={command}
                dirty={drafts.dirtyKeys.includes(command.id)}
                onPress={() => openCommand(command.id, commandLabel(command))}
              />
            ))}
          </SheetSection>
        </>
      );
    };

    return (
      <SheetPage footer={isDirty ? <SaveFooter drafts={drafts} /> : undefined}>
        <SheetSections>
          <Box px={1}>
            <Typography level="body-sm" textColor="muted">
              {t("bots.commandPermissions.description", { name: botName })}
            </Typography>
          </Box>
          {renderCommands()}
        </SheetSections>
      </SheetPage>
    );
  },
);

interface CommandRowProps {
  command: APIApplicationCommand;
  dirty: boolean;
  onPress: () => void;
}

const CommandRow = ({ command, dirty, onPress }: CommandRowProps) => {
  const { theme } = useTheme();
  const Icon = COMMAND_ICONS[command.type];

  return (
    <SheetRow
      label={commandLabel(command)}
      start={
        <Icon
          size={ROW_ICON_SIZE}
          weight="bold"
          color={theme.typography.colors.muted}
        />
      }
      end={dirty ? <DirtyDot /> : undefined}
      caret
      onPress={onPress}
    />
  );
};

export function useBotCommandPermissionsSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("space");

  return useCallback(
    (props: BotProps) =>
      show(<BotCommandsPage {...props} />, {
        key: `bot-commands-${props.space.id}-${props.applicationId}`,
        title: t("bots.commandPermissions.title"),
        size: "tall",
      }),
    [show, t],
  );
}
