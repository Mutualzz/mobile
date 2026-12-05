import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { useChannelOverwriteDrafts } from "@components/ChannelSettings/channelOverwriteDrafts";
import { useChannelPermissionsPage } from "@components/ChannelSettings/ChannelPermissionsPages";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSpaceInvitePage } from "@components/Space/SpaceInvitePage";
import { InviteRow } from "@components/SpaceSettings/SpaceInvitesSettings";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APIChannel } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useScaledFeedPreviewSizes } from "@utils/accessibilityLayout";
import { observer } from "mobx-react-lite";
import {
  GearSixIcon,
  PaintBrushIcon,
  PaperPlaneTiltIcon,
} from "phosphor-react-native";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const ChannelOverviewPage = observer(({ channel }: { channel: Channel }) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const feedSizes = useScaledFeedPreviewSizes();
  const [name, setName] = useState(channel.name ?? "");
  const [topic, setTopic] = useState(channel.topic ?? "");
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [error, setError] = useState<string | null>(null);
  const isCategory = channel.isCategory;
  const { setUnsaved } = page;
  const dirty =
    name.trim() !== (channel.name ?? "") ||
    (!isCategory && topic !== (channel.topic ?? ""));

  useEffect(() => {
    setUnsaved(dirty);
  }, [dirty, setUnsaved]);

  const { mutate: save, isPending } = useMutation({
    mutationKey: ["channel-settings", channel.id],
    mutationFn: () => {
      const changes: { name?: string; topic?: string } = {};
      const trimmedName = name.trim();
      if (trimmedName !== channel.name) changes.name = trimmedName;
      if (!isCategory && topic !== (channel.topic ?? "")) changes.topic = topic;
      return app.rest.patch<APIChannel>(`/channels/${channel.id}`, changes);
    },
    onMutate: () => setError(null),
    onSuccess: (data) => {
      channel.space?.updateChannel(data);
      setUnsaved(false);
      page.pop();
    },
    onError: (saveError) =>
      setError(formatRestError(saveError, tCommon("errors.unknown"))),
  });

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={tCommon("save")}
          pending={isPending}
          disabled={!name.trim()}
          onPress={() => save()}
        />
      }
    >
      <View style={styles.form}>
        <SheetField
          label={
            isCategory
              ? t("channels.createCategory.name")
              : t("channels.create.name")
          }
          required
          value={name}
          onChangeText={setName}
        />
        {isCategory ? null : (
          <View style={styles.field}>
            <Typography weight={500} level="body-sm">
              {t("channels.topic")}
            </Typography>
            <MarkdownInput
              paddingLeft={14}
              paddingRight={14}
              paddingTop={12}
              paddingBottom={12}
              value={topic}
              onChange={setTopic}
              selection={selection}
              onChangeSelection={setSelection}
              channelId={channel.id}
              style={{ minHeight: feedSizes.composerMinHeight }}
            />
            <Typography level="body-xs" textColor="muted">
              {t("channels.topicHint")}
            </Typography>
          </View>
        )}
        {error ? (
          <Typography level="body-sm" color="danger" variant="plain">
            {error}
          </Typography>
        ) : null}
      </View>
    </SheetPage>
  );
});

const ChannelInvitesPage = observer(({ channel }: { channel: Channel }) => {
  const { t } = useTranslation("space");
  const openInvite = useSpaceInvitePage();
  const space = channel.space;
  const [now, setNow] = useState(new Date());

  useQuery({
    queryKey: ["space-invites", space?.id],
    queryFn: () => space?.fetchInvites() ?? null,
    enabled: !!space,
  });

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  if (!space) return null;

  const invites = space.inviteList.filter(
    (invite) => String(invite.channelId) === String(channel.id),
  );

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={t("channels.createInviteLink")}
          onPress={() => openInvite(space, channel)}
        />
      }
    >
      <View style={styles.form}>
        <Typography weight={500} level="body-sm">
          {t("invites.activeLinks")}
        </Typography>
        {invites.length === 0 ? (
          <Typography level="body-sm" textColor="muted">
            {t("invites.empty")}
          </Typography>
        ) : (
          invites.map((invite) => (
            <InviteRow key={invite.code} invite={invite} now={now} />
          ))
        )}
      </View>
    </SheetPage>
  );
});

const ChannelSettingsPage = observer(({ channel }: { channel: Channel }) => {
  const { t } = useTranslation("space");
  const page = useSheetPage();
  const drafts = useChannelOverwriteDrafts(channel);
  const openPermissions = useChannelPermissionsPage();
  const { setUnsaved } = page;
  const permissionsDirty = drafts.isDirty;

  useEffect(() => {
    setUnsaved(permissionsDirty);
  }, [permissionsDirty, setUnsaved]);
  const me = channel.space?.members.me;
  const canManageChannels = me?.hasPermission("ManageChannels", channel);
  const canManageRoles = me?.hasPermission("ManageRoles", channel);
  const canInvite =
    !channel.isCategory && me?.hasPermission("CreateInvites", channel);

  const subtitle = channel.isCategory
    ? (channel.name ?? "")
    : `#${channel.name}`;

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {canManageChannels ? (
            <SheetRow
              label={t("channels.pages.overview")}
              icon={PaintBrushIcon}
              caret
              onPress={() =>
                page.push(<ChannelOverviewPage channel={channel} />, {
                  key: `channel-overview-${channel.id}`,
                  title: t("channels.pages.overview"),
                  subtitle,
                })
              }
            />
          ) : null}
          {canManageRoles ? (
            <SheetRow
              label={t("channels.pages.permissions")}
              icon={GearSixIcon}
              caret
              onPress={() => openPermissions(drafts)}
            />
          ) : null}
          {canInvite ? (
            <SheetRow
              label={t("channels.pages.invites")}
              icon={PaperPlaneTiltIcon}
              caret
              onPress={() =>
                page.push(<ChannelInvitesPage channel={channel} />, {
                  key: `channel-invites-${channel.id}`,
                  title: t("channels.pages.invites"),
                  subtitle,
                })
              }
            />
          ) : null}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
});

export function useChannelSettings() {
  const { push } = useSheetPage();
  const { t } = useTranslation("space");

  return useCallback(
    (channel: Channel) =>
      push(<ChannelSettingsPage channel={channel} />, {
        key: `channel-settings-${channel.id}`,
        header: "entity",
        entity: {
          avatar: <ChannelEntityIcon channel={channel} />,
          name: channel.name ?? "",
          detail: t("channels.settingsTitle"),
        },
      }),
    [push, t],
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 12,
  },
  field: {
    gap: 6,
  },
});
