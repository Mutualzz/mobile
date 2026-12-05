import { Button } from "@components/Button";
import { GroupDMIcon } from "@components/DMChannel/DMChannelIcon";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheet } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { Snowflake } from "@mutualzz/client";
import { ChannelType } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { Post } from "@stores/objects/Post";
import type { User } from "@stores/objects/User";
import { dmChannelTitle } from "@utils/dmChannelTitle";
import { observer } from "mobx-react-lite";
import { CheckIcon } from "phosphor-react-native";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

const SHARE_AVATAR_SIZE = 32;

function SendButton({
  sent,
  sending,
  onSend,
}: {
  sent: boolean;
  sending: boolean;
  onSend: () => void;
}) {
  const { t } = useTranslation("chat");

  return (
    <Button
      size="sm"
      variant={sent ? "soft" : "solid"}
      disabled={sent || sending}
      onPress={onSend}
    >
      {sent ? (
        <CheckIcon size={16} />
      ) : sending ? (
        t("feed.share.sending")
      ) : (
        t("feed.share.send")
      )}
    </Button>
  );
}

const SharePostPage = observer(({ post }: { post: Post }) => {
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const [sentTo, setSentTo] = useState<Set<string>>(new Set());
  const [sendingTo, setSendingTo] = useState<Set<string>>(new Set());
  const sendingKeysRef = useRef<Set<string>>(new Set());

  const runSend = async (key: string, action: () => Promise<void>) => {
    if (sentTo.has(key) || sendingKeysRef.current.has(key)) return;

    sendingKeysRef.current.add(key);
    setSendingTo(new Set(sendingKeysRef.current));

    try {
      await action();
      setSentTo((previous) => new Set(previous).add(key));
      if (!post.shared) void post.toggleShare();
    } catch {
      return;
    } finally {
      sendingKeysRef.current.delete(key);
      setSendingTo(new Set(sendingKeysRef.current));
    }
  };

  const shareInto = (channel: Channel) =>
    channel.sendMessage({
      content: "",
      nonce: Snowflake.generate(),
      sharedPostId: post.id,
    });

  const sendToChannel = (channel: Channel) =>
    runSend(channel.id, async () => {
      await shareInto(channel);
    });

  const sendToFriend = (friend: User) =>
    runSend(`friend:${friend.id}`, async () => {
      const channel = await app.channels.openDM(friend.id);
      await shareInto(channel);
    });

  const dmUserIds = new Set(
    app.channels.dms
      .filter((channel) => channel.type === ChannelType.DM)
      .map((channel) => channel.dmRecipient?.id)
      .filter((id): id is string => !!id),
  );

  const friendsWithoutDM = app.relationships.all
    .filter((relationship) => relationship.isFriend)
    .map((relationship) => relationship.otherUser)
    .filter((user): user is User => !!user)
    .filter((user) => !dmUserIds.has(user.id));

  const hasNothingToShow =
    app.channels.dms.length === 0 && friendsWithoutDM.length === 0;

  return (
    <SheetPage>
      {hasNothingToShow ? (
        <Typography level="body-sm" textColor="muted">
          {t("feed.empty.shareTargets")}
        </Typography>
      ) : (
        <SheetSections>
          {app.channels.dms.length > 0 ? (
            <SheetSection>
              {app.channels.dms.map((channel) => {
                const friendKey =
                  channel.type === ChannelType.DM && channel.dmRecipient
                    ? `friend:${channel.dmRecipient.id}`
                    : null;

                return (
                  <SheetRow
                    key={channel.id}
                    label={dmChannelTitle(channel, t, tCommon)}
                    start={
                      channel.type === ChannelType.GroupDM ? (
                        <GroupDMIcon
                          channel={channel}
                          size={SHARE_AVATAR_SIZE}
                        />
                      ) : (
                        <UserAvatar
                          user={channel.dmRecipient}
                          size={SHARE_AVATAR_SIZE}
                        />
                      )
                    }
                    end={
                      <SendButton
                        sent={
                          sentTo.has(channel.id) ||
                          (!!friendKey && sentTo.has(friendKey))
                        }
                        sending={
                          sendingTo.has(channel.id) ||
                          (!!friendKey && sendingTo.has(friendKey))
                        }
                        onSend={() => void sendToChannel(channel)}
                      />
                    }
                  />
                );
              })}
            </SheetSection>
          ) : null}
          {friendsWithoutDM.length > 0 ? (
            <SheetSection>
              {friendsWithoutDM.map((friend) => (
                <SheetRow
                  key={friend.id}
                  label={friend.displayName}
                  start={<UserAvatar user={friend} size={SHARE_AVATAR_SIZE} />}
                  end={
                    <SendButton
                      sent={sentTo.has(`friend:${friend.id}`)}
                      sending={sendingTo.has(`friend:${friend.id}`)}
                      onSend={() => void sendToFriend(friend)}
                    />
                  }
                />
              ))}
            </SheetSection>
          ) : null}
        </SheetSections>
      )}
    </SheetPage>
  );
});

export function useSharePostSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("chat");

  return useCallback(
    (post: Post) =>
      show(<SharePostPage post={post} />, {
        key: `share-post-${post.id}`,
        title: t("feed.share.title"),
      }),
    [show, t],
  );
}
