import { resolveRawPillLabel } from "@utils/markdown/appLinkLabels";
import { formatTimestampLabel } from "@utils/formatTimestamp";
import { rawMarkdownToFriendly } from "@utils/markdown/mentionEntities";
import { ChannelTopicField } from "@components/Channel/ChannelTopicField";
import { channelFieldToRawMarkdown } from "@utils/markdown/channelFieldMarkdown";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelName } from "@components/Channel/ChannelName";
import { ChannelIconField } from "@components/Channel/ChannelIconField";
import { useChannelIconDraft } from "@components/Channel/useChannelIconDraft";
import { ChannelNameField } from "@components/Channel/ChannelNameField";
import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { NsfwFlagToggle } from "@components/Space/NsfwFlagToggle";
import { useChannelOverwriteDrafts } from "@components/ChannelSettings/channelOverwriteDrafts";
import { useChannelPermissionsPage } from "@components/ChannelSettings/ChannelPermissionsPages";
import { ChannelForumPage } from "@components/ChannelSettings/ChannelForumPage";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSpaceInvitePage } from "@components/Space/SpaceInvitePage";
import { InviteRow } from "@components/SpaceSettings/SpaceInvitesSettings";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  formatRestError,
  formatSlowmodeDuration,
  SLOWMODE_OPTIONS_SECONDS,
} from "@mutualzz/client";
import type { APIChannel } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useScaledFeedPreviewSizes } from "@utils/accessibilityLayout";
import { observer } from "mobx-react-lite";
import {
  ChatsTeardropIcon,
  GearSixIcon,
  PaintBrushIcon,
  PaperPlaneTiltIcon,
} from "phosphor-react-native";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const ChannelSlowmodePage = ({
  selected,
  onSelect,
}: {
  selected: number;
  onSelect: (seconds: number) => void;
}) => {
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const page = useSheetPage();

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {SLOWMODE_OPTIONS_SECONDS.map((seconds) => (
            <SheetRow
              key={seconds}
              label={
                seconds === 0
                  ? t("channels.slowmodeOff")
                  : formatSlowmodeDuration(seconds, tCommon)
              }
              selectionRole="radio"
              checked={selected === seconds}
              onPress={() => {
                onSelect(seconds);
                page.pop();
              }}
            />
          ))}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

const ChannelOverviewPage = observer(({ channel }: { channel: Channel }) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t, i18n } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const feedSizes = useScaledFeedPreviewSizes();
  const [name, setName] = useState(channel.name ?? "");
  const [topicDraft, setTopicDraft] = useState(() =>
    rawMarkdownToFriendly(
      channel.topic ?? "",
      (id) => {
        const member = channel.space?.members.get(id);
        const user = app.users.get(id);
        return member?.displayName || user?.displayName || user?.username;
      },
      (id) => channel.space?.roles.get(id)?.name,
      (id) => markdownToPlainText(app.channels.get(id)?.name) || undefined,
      (raw) => formatTimestampLabel(raw, i18n.language),
      (url) => resolveRawPillLabel(app, url),
    ),
  );
  const rawName = channelFieldToRawMarkdown(app, name, [], channel.spaceId);
  const rawTopic = channelFieldToRawMarkdown(
    app,
    topicDraft.text,
    topicDraft.entities,
    channel.spaceId,
  );
  const [rateLimitPerUser, setRateLimitPerUser] = useState(
    channel.rateLimitPerUser,
  );
  const [error, setError] = useState<string | null>(null);
  const iconDraft = useChannelIconDraft();
  const isCategory = channel.isCategory;
  const { setUnsaved } = page;
  const dirty =
    iconDraft.change !== null ||
    rawName.trim() !== (channel.name ?? "") ||
    (!isCategory && rawTopic !== (channel.topic ?? "")) ||
    (!isCategory && rateLimitPerUser !== channel.rateLimitPerUser);

  useEffect(() => {
    setUnsaved(dirty);
  }, [dirty, setUnsaved]);

  const { mutate: save, isPending } = useMutation({
    mutationKey: ["channel-settings", channel.id],
    mutationFn: async () => {
      const { change } = iconDraft;
      const changes: {
        name?: string;
        topic?: string;
        rateLimitPerUser?: number;
        iconEmojiId?: string | null;
        iconEmojiName?: string | null;
        removeIcon?: boolean;
      } = {};
      const trimmedName = rawName.trim();
      if (trimmedName !== channel.name) changes.name = trimmedName;
      if (!isCategory && rawTopic !== (channel.topic ?? ""))
        changes.topic = rawTopic;
      if (!isCategory && rateLimitPerUser !== channel.rateLimitPerUser)
        changes.rateLimitPerUser = rateLimitPerUser;
      if (change?.type === "emoji") {
        changes.iconEmojiId = change.emojiId;
        changes.iconEmojiName = change.emojiName;
      }
      if (change?.type === "remove") changes.removeIcon = true;

      if (change?.type === "image") {
        const formData = new FormData();
        iconDraft.appendTo(formData);
        const updated = await app.rest.patchFormData<APIChannel>(
          `/channels/${channel.id}`,
          formData,
        );
        channel.space?.updateChannel(updated);
        iconDraft.select(null);
        if (Object.keys(changes).length === 0) return updated;
      }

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

  const openSlowmode = () =>
    page.push(
      <ChannelSlowmodePage
        selected={rateLimitPerUser}
        onSelect={setRateLimitPerUser}
      />,
      { key: "channel-slowmode", title: t("channels.slowmode") },
    );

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
        <ChannelNameField
          label={
            isCategory
              ? t("channels.createCategory.name")
              : t("channels.create.name")
          }
          required
          value={name}
          onChange={setName}
          channelId={channel.id}
          spaceId={channel.spaceId}
        />
        {channel.spaceId ? (
          <ChannelIconField
            spaceId={channel.spaceId}
            type={channel.type}
            channel={channel}
            draft={iconDraft}
            disabled={isPending}
          />
        ) : null}
        {isCategory ? null : (
          <View style={styles.field}>
            <Typography weight={500} level="body-sm">
              {channel.isForum ? t("forum.guidelines") : t("channels.topic")}
            </Typography>
            <ChannelTopicField
              value={topicDraft.text}
              onChange={(text) =>
                setTopicDraft((previous) => ({ ...previous, text }))
              }
              entities={topicDraft.entities}
              onChangeEntities={(entities) =>
                setTopicDraft((previous) => ({ ...previous, entities }))
              }
              channelId={channel.id}
              spaceId={channel.spaceId}
              minHeight={feedSizes.topicMinHeight}
            />
            <Typography level="body-xs" textColor="muted">
              {channel.isForum
                ? t("forum.guidelinesHint")
                : t("channels.topicHint")}
            </Typography>
          </View>
        )}
        {isCategory ? null : (
          <View style={styles.field}>
            <SheetSection>
              <SheetRow
                label={t("channels.slowmode")}
                description={
                  rateLimitPerUser === 0
                    ? t("channels.slowmodeOff")
                    : formatSlowmodeDuration(rateLimitPerUser, tCommon)
                }
                caret
                onPress={openSlowmode}
              />
            </SheetSection>
            <Typography level="body-xs" textColor="muted">
              {channel.isForum
                ? t("forum.postCreationSlowmodeHint")
                : t("channels.slowmodeHint")}
            </Typography>
          </View>
        )}
        {isCategory ? null : (
          <NsfwFlagToggle kind="channel" channel={channel} />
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
    ? markdownToPlainText(channel.name)
    : `#${markdownToPlainText(channel.name)}`;
  const subtitleNode = (
    <ChannelName
      hash={!channel.isCategory}
      name={channel.name}
      spaceId={channel.spaceId}
      level="body-xs"
      textColor="muted"
    />
  );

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
                  subtitleNode,
                })
              }
            />
          ) : null}
          {canManageChannels && channel.isForum ? (
            <SheetRow
              label={t("channels.pages.forum")}
              icon={ChatsTeardropIcon}
              caret
              onPress={() =>
                page.push(<ChannelForumPage channel={channel} />, {
                  key: `channel-forum-${channel.id}`,
                  title: t("channels.pages.forum"),
                  subtitle,
                  subtitleNode,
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
                  subtitleNode,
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
          name: markdownToPlainText(channel.name),
          nameNode: (
            <ChannelName
              name={channel.name}
              spaceId={channel.spaceId}
              level="body-lg"
              textStyle={{ fontWeight: "700" }}
            />
          ),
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
