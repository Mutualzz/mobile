import { Button } from "@components/Button";
import { ChannelNameInText } from "@components/Channel/ChannelNameInText";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { monospaceFontFamily } from "@components/Markdown/components/CodeBlock";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { Snowflake } from "@mutualzz/client";
import {
  ChannelType,
  InviteType,
  type APIInvite,
  type HttpException,
} from "@mutualzz/types";
import { InputDefault, Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { Invite } from "@stores/objects/Invite";
import type { Space } from "@stores/objects/Space";
import type { User } from "@stores/objects/User";
import { useMutation, useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import * as Clipboard from "expo-clipboard";
import { observer } from "mobx-react-lite";
import { CheckIcon, CopyIcon } from "phosphor-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const COPIED_RESET_MS = 2000;
const KEEPALIVE_INTERVAL_MS = 12000;
const DEFAULT_EXPIRATION_INDEX = 5;
const DEFAULT_MAX_USES_INDEX = 0;

const EXPIRATION_OPTIONS = [
  { labelKey: "invites.expiry.30minutes", value: 1800 },
  { labelKey: "invites.expiry.1hour", value: 3600 },
  { labelKey: "invites.expiry.6hours", value: 21600 },
  { labelKey: "invites.expiry.12hours", value: 43200 },
  { labelKey: "invites.expiry.1day", value: 86400 },
  { labelKey: "invites.expiry.7days", value: 604800 },
  { labelKey: "invites.expiry.never", value: null },
] as const;

const MAX_USES_OPTIONS = [
  { labelKey: "invites.maxUses.noLimit", value: 0 },
  { labelKey: "invites.maxUses.1use", value: 1 },
  { labelKey: "invites.maxUses.5uses", value: 5 },
  { labelKey: "invites.maxUses.10uses", value: 10 },
  { labelKey: "invites.maxUses.25uses", value: 25 },
  { labelKey: "invites.maxUses.50uses", value: 50 },
  { labelKey: "invites.maxUses.100uses", value: 100 },
] as const;

type CreateInviteResponse = APIInvite & { editSessionId?: string };

interface InviteLimits {
  expiresAfter: number | null;
  maxUses: number;
}

const resolveLandingChannel = (space: Space, channel?: Channel | null) =>
  channel ??
  space.firstNavigableChannel ??
  space.visibleChannels.find((item) => item.type === ChannelType.Text);

interface EditInvitePageProps {
  space: Space;
  invite: Invite;
  editSessionId: string | null;
  limits: InviteLimits;
  onSaved: (updated: APIInvite, limits: InviteLimits) => void;
}

const EditInvitePage = ({
  space,
  invite,
  editSessionId,
  limits,
  onSaved,
}: EditInvitePageProps) => {
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const page = useSheetPage();
  const [expiresAfter, setExpiresAfter] = useState(limits.expiresAfter);
  const [maxUses, setMaxUses] = useState(limits.maxUses);
  const sessionHeaders: Record<string, string> = editSessionId
    ? { "x-invite-edit-session": editSessionId }
    : {};

  const { mutate: saveInvite, isPending: saving } = useMutation({
    mutationKey: ["updateInvite", invite.code],
    mutationFn: () =>
      app.rest.patch<APIInvite>(
        `/spaces/${space.id}/invites/${invite.code}`,
        { maxUses, expiresAt: expiresAfter },
        {},
        sessionHeaders,
      ),
    onSuccess: (updated) => {
      onSaved(updated, { expiresAfter, maxUses });
      page.pop();
    },
  });

  useEffect(() => {
    if (!editSessionId) return;
    const keepAliveTimer = setInterval(() => {
      void app.rest
        .post(
          `/spaces/${space.id}/invites/${invite.code}/keepalive`,
          null,
          {},
          { "x-invite-edit-session": editSessionId },
        )
        .catch(() => null);
    }, KEEPALIVE_INTERVAL_MS);
    return () => clearInterval(keepAliveTimer);
  }, [app.rest, editSessionId, invite.code, space.id]);

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={tCommon("save")}
          pending={saving}
          onPress={() => saveInvite()}
        />
      }
    >
      <SheetSections>
        <SheetSection label={t("invites.modal.expireAfter")}>
          {EXPIRATION_OPTIONS.map((option) => (
            <SheetRow
              key={String(option.value)}
              label={t(option.labelKey)}
              selectionRole="radio"
              checked={expiresAfter === option.value}
              onPress={() => setExpiresAfter(option.value)}
            />
          ))}
        </SheetSection>
        <SheetSection label={t("invites.modal.maxUses")}>
          {MAX_USES_OPTIONS.map((option) => (
            <SheetRow
              key={option.value}
              label={t(option.labelKey)}
              selectionRole="radio"
              checked={maxUses === option.value}
              onPress={() => setMaxUses(option.value)}
            />
          ))}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

interface SendButtonProps {
  sent: boolean;
  sending: boolean;
  onSend: () => void;
}

const SendButton = ({ sent, sending, onSend }: SendButtonProps) => {
  const { t } = useTranslation("chat");

  return (
    <Button
      size="sm"
      variant={sent ? "soft" : "solid"}
      disabled={sent || sending}
      onPress={onSend}
    >
      {sent ? (
        <CheckIcon size={16} weight="bold" />
      ) : sending ? (
        t("feed.share.sending")
      ) : (
        t("feed.share.send")
      )}
    </Button>
  );
};

interface SpaceInvitePageProps {
  space: Space;
  channel?: Channel | null;
}

const SpaceInvitePage = observer(({ space, channel }: SpaceInvitePageProps) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const page = useSheetPage();
  const [invite, setInvite] = useState<Invite | null>(null);
  const [editSessionId, setEditSessionId] = useState<string | null>(null);
  const [limits, setLimits] = useState<InviteLimits>({
    expiresAfter: EXPIRATION_OPTIONS[DEFAULT_EXPIRATION_INDEX].value,
    maxUses: MAX_USES_OPTIONS[DEFAULT_MAX_USES_INDEX].value,
  });
  const [copied, setCopied] = useState(false);
  const [temporary, setTemporary] = useState(false);
  const [search, setSearch] = useState("");
  const [sentTo, setSentTo] = useState<Set<string>>(() => new Set());
  const [sendingTo, setSendingTo] = useState<Set<string>>(() => new Set());
  const sendingKeysRef = useRef(new Set<string>());
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const landingChannel = resolveLandingChannel(space, channel);
  const vanityCode = temporary ? null : (space.activeVanityCode ?? null);

  const { data, isLoading, error } = useQuery<
    CreateInviteResponse | undefined,
    HttpException
  >({
    queryKey: ["createInvite", space.id, landingChannel?.id],
    queryFn: () => space.createInvite(landingChannel?.id),
    enabled: !!space.id && !vanityCode,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (isLoading || !data) return;
    setInvite(new Invite(app, data));
    space.addInvite(data);
    setEditSessionId(data.editSessionId ?? null);
  }, [app, data, isLoading, space]);

  useEffect(
    () => () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    },
    [],
  );

  const inviteCode = vanityCode ?? invite?.code;
  const inviteUrl = Invite.constructUrl(inviteCode ?? "");
  const ready = vanityCode ? true : !isLoading && !error && !!invite;
  const loadingLink = !vanityCode && isLoading;
  const linkError = vanityCode ? null : error;

  const copyInviteLink = async () => {
    if (!inviteCode) return;
    await Clipboard.setStringAsync(inviteUrl);
    setCopied(true);
    if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = setTimeout(
      () => setCopied(false),
      COPIED_RESET_MS,
    );
  };

  const runSend = async (key: string, action: () => Promise<void>) => {
    if (!inviteCode || sentTo.has(key) || sendingKeysRef.current.has(key))
      return;
    sendingKeysRef.current.add(key);
    setSendingTo(new Set(sendingKeysRef.current));
    try {
      await action();
      setSentTo((previous) => new Set(previous).add(key));
    } finally {
      sendingKeysRef.current.delete(key);
      setSendingTo(new Set(sendingKeysRef.current));
    }
  };

  const sendInvite = (targetChannel: Channel) =>
    targetChannel.sendMessage({
      content: "",
      nonce: Snowflake.generate(),
      codedLinks: [{ type: InviteType.Space, code: inviteCode! }],
    });

  const sendToChannel = (targetChannel: Channel) =>
    void runSend(targetChannel.id, async () => {
      await sendInvite(targetChannel);
    }).catch(() => null);

  const sendToFriend = (friend: User) =>
    void runSend(`friend:${friend.id}`, async () => {
      await sendInvite(await app.channels.openDM(friend.id));
    }).catch(() => null);

  const openEdit = () => {
    if (!invite) return;
    page.push(
      <EditInvitePage
        space={space}
        invite={invite}
        editSessionId={editSessionId}
        limits={limits}
        onSaved={(updated, savedLimits) => {
          setInvite(new Invite(app, updated));
          space.addInvite(updated);
          setEditSessionId(null);
          setLimits(savedLimits);
        }}
      />,
      {
        key: `space-invite-edit-${space.id}`,
        title: t("invites.modal.editTitle"),
      },
    );
  };

  const query = search.trim().toLowerCase();
  const isSpaceMember = (userId: string) => !!space.members.get(userId);
  const matchesSearch = (user: User) =>
    !query ||
    user.displayName.toLowerCase().includes(query) ||
    user.username.toLowerCase().includes(query);

  const dmUserIds = new Set(
    app.channels.dms
      .filter((dmChannel) => dmChannel.type === ChannelType.DM)
      .map((dmChannel) => dmChannel.dmRecipient?.id)
      .filter((userId): userId is string => !!userId),
  );

  const filteredDms = app.channels.dms.filter((dmChannel) => {
    if (dmChannel.type === ChannelType.DM) {
      const recipient = dmChannel.dmRecipient;
      if (!recipient || isSpaceMember(recipient.id)) return false;
      return matchesSearch(recipient);
    }
    const recipients = dmChannel.dmRecipients.filter(
      (user) => !isSpaceMember(user.id),
    );
    if (recipients.length === 0) return false;
    return !query || recipients.some(matchesSearch);
  });

  const friendsWithoutDm = app.relationships.all
    .filter((relationship) => relationship.isFriend)
    .map((relationship) => relationship.otherUser)
    .filter((user): user is User => !!user)
    .filter((user) => !dmUserIds.has(user.id))
    .filter((user) => !isSpaceMember(user.id))
    .filter(matchesSearch);

  const hasRecipients = filteredDms.length > 0 || friendsWithoutDm.length > 0;

  const expiryText = vanityCode
    ? `${t("invites.modal.expiresPrefix")}${t("invites.modal.expiresNever")}.`
    : invite
      ? `${t("invites.modal.expiresPrefix")}${
          invite.expiresAt
            ? dayjs(invite.expiresAt).fromNow()
            : t("invites.modal.expiresNever")
        }${
          invite.maxUses > 0
            ? t("invites.modal.expiresAfterUses", { count: invite.maxUses })
            : ""
        }.`
      : null;

  return (
    <SheetPage>
      <SheetSections>
        {ready ? (
          <InputDefault
            fullWidth
            placeholder={t("invites.modal.searchFriends")}
            value={search}
            onChangeText={setSearch}
          />
        ) : null}
        {ready && hasRecipients ? (
          <SheetSection>
            {filteredDms.map((dmChannel) => {
              const isGroup = dmChannel.type === ChannelType.GroupDM;
              return (
                <SheetRow
                  key={dmChannel.id}
                  label={
                    isGroup
                      ? (dmChannel.name ??
                        dmChannel.dmRecipients
                          .map((recipient) => recipient.displayName)
                          .join(", "))
                      : (dmChannel.dmRecipient?.displayName ?? "")
                  }
                  start={
                    <UserAvatar
                      user={
                        isGroup
                          ? dmChannel.dmRecipientsList[0]
                          : dmChannel.dmRecipient
                      }
                      size="sm"
                    />
                  }
                  end={
                    <SendButton
                      sent={sentTo.has(dmChannel.id)}
                      sending={sendingTo.has(dmChannel.id)}
                      onSend={() => sendToChannel(dmChannel)}
                    />
                  }
                />
              );
            })}
            {friendsWithoutDm.map((friend) => (
              <SheetRow
                key={friend.id}
                label={friend.displayName}
                start={<UserAvatar user={friend} size="sm" />}
                end={
                  <SendButton
                    sent={sentTo.has(`friend:${friend.id}`)}
                    sending={sendingTo.has(`friend:${friend.id}`)}
                    onSend={() => sendToFriend(friend)}
                  />
                }
              />
            ))}
          </SheetSection>
        ) : null}
        {ready && !hasRecipients ? (
          <Typography level="body-sm" textColor="muted" style={styles.caption}>
            {query
              ? t("invites.modal.noResults")
              : t("invites.modal.noFriends")}
          </Typography>
        ) : null}
        <SheetSection label={t("invites.modal.inviteLink")}>
          <View style={styles.linkRow}>
            <Typography
              level="body-sm"
              color={linkError ? "danger" : undefined}
              textColor={loadingLink ? "muted" : undefined}
              style={[styles.linkText, { fontFamily: monospaceFontFamily }]}
              numberOfLines={2}
            >
              {loadingLink
                ? t("actions.creating")
                : (linkError?.message ?? inviteUrl)}
            </Typography>
            <Button
              size="sm"
              variant="soft"
              startDecorator={<CopyIcon size={16} />}
              disabled={!ready || copied}
              onPress={() => void copyInviteLink()}
            >
              {copied
                ? t("invites.copiedToClipboard")
                : t("invites.copyInviteUrl")}
            </Button>
          </View>
          {space.activeVanityCode ? (
            <SheetRow
              label={
                temporary
                  ? t("invites.modal.useVanity")
                  : t("invites.modal.createTemporary")
              }
              onPress={() => setTemporary((current) => !current)}
            />
          ) : null}
          {ready && !vanityCode ? (
            <SheetRow
              label={t("actions.editInviteLink")}
              caret
              onPress={openEdit}
            />
          ) : null}
        </SheetSection>
        {ready && expiryText ? (
          <Typography level="body-xs" textColor="muted" style={styles.caption}>
            {expiryText}
          </Typography>
        ) : null}
      </SheetSections>
    </SheetPage>
  );
});

export function useSpaceInvitePage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("space");

  return useCallback(
    (space: Space, channel?: Channel | null) => {
      const landingChannel = resolveLandingChannel(space, channel);
      push(<SpaceInvitePage space={space} channel={channel} />, {
        key: `space-invite-${space.id}`,
        title: t("invites.modal.title", { spaceName: space.name }),
        subtitle: t("invites.modal.landingChannel", {
          channelName: markdownToPlainText(landingChannel?.name) || "general",
        }),
        subtitleNode: landingChannel?.name ? (
          <ChannelNameInText
            name={landingChannel.name}
            spaceId={landingChannel.spaceId}
            level="body-xs"
            textColor="muted"
            multiline={false}
            format={(name) =>
              t("invites.modal.landingChannel", { channelName: name })
            }
          />
        ) : undefined,
        size: "tall",
      });
    },
    [push, t],
  );
}

const styles = StyleSheet.create({
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  linkText: {
    flex: 1,
    minWidth: 0,
  },
  caption: {
    paddingHorizontal: 4,
  },
});
