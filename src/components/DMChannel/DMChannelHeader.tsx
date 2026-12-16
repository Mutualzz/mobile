import { useDMCallSheet } from "@components/DMChannel/DMCallSheetPage";
import { DMChannelIcon } from "@components/DMChannel/DMChannelIcon";
import { requestDMCallSheet } from "@components/DMChannel/dmCallSheetRequest";
import { ChatHeader, ChatHeaderAction } from "@components/Chat/ChatHeader";
import { useChatPanels } from "@contexts/ChatPanels.context";
import { ChannelType } from "@mutualzz/types";
import { useScaledSquareSize } from "@utils/accessibilityLayout";
import type { Channel } from "@stores/objects/Channel";
import { useAppStore } from "@hooks/useStores";
import {
  DotsThreeOutlineVerticalIcon,
  MagnifyingGlassIcon,
  PhoneIcon,
  UserPlusIcon,
  UsersIcon,
} from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { observer } from "mobx-react-lite";

interface Props {
  channel: Channel;
  onOpenSearch?: () => void;
  onOpenAddRecipient?: () => void;
  onOpenManage?: () => void;
  onOpenUserMenu?: () => void;
}

export const DMChannelHeader = observer(function DMChannelHeader({
  channel,
  onOpenSearch,
  onOpenAddRecipient,
  onOpenManage,
  onOpenUserMenu,
}: Props) {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const dmCallSheet = useDMCallSheet();
  const chatPanels = useChatPanels();
  const headerIconSize = useScaledSquareSize(32);

  const title =
    channel.type === ChannelType.DM
      ? (channel.dmRecipient?.displayName ?? t("deletedUser"))
      : (channel.name ??
          channel.dmRecipients
            .map((user) => user.displayName)
            .filter(Boolean)
            .join(", ")) ||
        t("groupDm.title");

  const isFull = (channel.recipientIds?.length ?? 0) >= 10;
  const callActive = app.calls.isActive(channel.id);
  const inThisCall =
    app.voice.currentChannelId === channel.id &&
    app.voice.connectionStatus !== "idle";
  const ringingForMe = app.calls.isRingingForMe(channel.id);
  const outgoing = app.calls.isOutgoing(channel.id);
  const participantCount = Array.from(channel.voiceStates.values()).length;

  const callStatus = !callActive
    ? null
    : ringingForMe
      ? t("call.incoming")
      : outgoing
        ? t("call.calling")
        : inThisCall
          ? t("call.inCall")
          : t("call.active");

  const shownSubtitle =
    callStatus && participantCount > 0
      ? `${callStatus} · ${participantCount}`
      : callStatus;

  return (
    <ChatHeader
      title={title}
      subtitle={shownSubtitle}
      icon={<DMChannelIcon channel={channel} size={headerIconSize} />}
      actions={
        <>
          {onOpenSearch ? (
            <ChatHeaderAction
              label={t("header.search")}
              onPress={onOpenSearch}
              icon={<MagnifyingGlassIcon weight="bold" />}
            />
          ) : null}
          <ChatHeaderAction
            color={callActive || inThisCall ? "success" : undefined}
            disabled={inThisCall}
            label={
              inThisCall
                ? t("call.inCall")
                : callActive
                  ? t("call.join")
                  : t("call.start")
            }
            onPress={() => {
              if (inThisCall) {
                dmCallSheet.open(channel.id);
                return;
              }
              requestDMCallSheet(String(channel.id));
              if (ringingForMe) {
                void app.calls.accept(channel.id);
                return;
              }
              if (callActive) {
                void app.voice.join({
                  spaceId: null,
                  channelId: channel.id,
                });
                return;
              }
              void app.calls.startCall(channel.id, { silent: false });
            }}
            onLongPress={() => {
              if (inThisCall || callActive) return;
              requestDMCallSheet(String(channel.id));
              void app.calls.startCall(channel.id, { silent: true });
            }}
            icon={<PhoneIcon weight="fill" />}
          />
          {channel.isGroupDM ? (
            <>
              <ChatHeaderAction
                onPress={onOpenAddRecipient}
                disabled={isFull}
                label={
                  isFull ? t("header.dm.groupFull") : t("header.dm.addToGroup")
                }
                icon={<UserPlusIcon weight="fill" />}
              />
              {chatPanels ? (
                <ChatHeaderAction
                  ref={chatPanels.registerMembersButton}
                  label={t("header.memberList.show")}
                  aria-expanded={app.chatPanels["@me"] === "members"}
                  onPress={() => app.setChatPanel("@me", "members")}
                  icon={<UsersIcon weight="fill" />}
                />
              ) : null}
              <ChatHeaderAction
                onPress={onOpenManage}
                label={t("groupDm.manage.title")}
                icon={<DotsThreeOutlineVerticalIcon weight="fill" />}
              />
            </>
          ) : (
            onOpenUserMenu && (
              <ChatHeaderAction
                onPress={onOpenUserMenu}
                label={t("groupDm.conversationOptionsA11y")}
                icon={<DotsThreeOutlineVerticalIcon weight="fill" />}
              />
            )
          )}
        </>
      }
    />
  );
});
