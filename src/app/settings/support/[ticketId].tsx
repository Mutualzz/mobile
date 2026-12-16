import { Button } from "@components/Button";
import { AppKeyboardAvoidingView } from "@components/Keyboard";
import { ListSkeleton } from "@components/Skeletons";
import { TicketMessages } from "@components/Support/TicketMessages";
import { TicketStatusChip } from "@components/Support/TicketStatusChip";
import { TICKET_MESSAGE_MAX_LENGTH } from "@components/Support/supportTickets";
import {
  useReplyToTicket,
  useSupportTicket,
} from "@components/Support/useSupportTickets";
import { useTicketDraft } from "@components/Support/useTicketDraft";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { formatColor } from "@mutualzz/ui-core";
import { InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import dayjs from "dayjs";
import { useLocalSearchParams } from "expo-router";
import { observer } from "mobx-react-lite";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

export default observer(function SupportTicketScreen() {
  const { t } = useTranslation("common");
  const { t: tSettings } = useTranslation("settings");
  const { theme } = useTheme();
  const { navigate } = useAppNavigation();
  const { ticketId = "" } = useLocalSearchParams<{ ticketId: string }>();
  const scrollRef = useRef<ScrollView>(null);
  const [reply, setReply] = useTicketDraft(`user:${ticketId}`);

  const { data: ticket, isLoading, isError } = useSupportTicket(ticketId);
  const { mutate: sendReply, isPending: sending } = useReplyToTicket(
    ticketId,
    () => setReply(""),
  );

  const isClosed = ticket?.status === "closed" || ticket?.status === "resolved";
  const canSend = !sending && !!reply.trim();

  const subtitle = ticket
    ? `${t(`support.categories.${ticket.category}`)} · ${t("support.openedAt", {
        date: dayjs(ticket.createdAt).format("MMM D, YYYY"),
      })}`
    : undefined;

  const send = () => {
    if (!canSend) return;
    sendReply(reply.trim());
  };

  return (
    <SettingsScreen
      title={ticket?.subject ?? t("support.myTickets")}
      subtitle={subtitle}
      contentStyle={styles.flex}
      headerRight={
        ticket ? (
          <TicketStatusChip
            status={ticket.status}
            label={t(`support.status.${ticket.status}`)}
          />
        ) : undefined
      }
    >
      <AppKeyboardAvoidingView>
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.messages}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() =>
            scrollRef.current?.scrollToEnd({ animated: false })
          }
        >
          {isLoading ? (
            <ListSkeleton
              label={t("support.loading")}
              count={3}
              leading="avatar"
              lines={3}
            />
          ) : isError || !ticket ? (
            <Typography
              level="body-sm"
              textColor="muted"
              style={styles.centered}
            >
              {t("support.ticketLoadFailed")}
            </Typography>
          ) : (
            <TicketMessages
              messages={ticket.messages}
              viewer="user"
              getAuthorName={(message) =>
                message.isStaff
                  ? t("support.staffLabel")
                  : message.author.globalName || message.author.username
              }
            />
          )}
        </ScrollView>

        {ticket ? (
          <View
            style={[
              styles.composer,
              {
                borderTopColor: formatColor(theme.typography.colors.primary, {
                  alpha: 10,
                  format: "hexa",
                }),
              },
            ]}
          >
            {isClosed ? (
              <View style={styles.closed}>
                <Typography
                  level="body-sm"
                  textColor="muted"
                  style={styles.centered}
                >
                  {t("support.ticketClosedHint")}
                </Typography>
                <Button
                  style={{ alignSelf: "center" }}
                  size="sm"
                  variant="soft"
                  onPress={() =>
                    navigate("/settings/support/new", { replace: true })
                  }
                >
                  {t("support.newTicket")}
                </Button>
              </View>
            ) : (
              <>
                <InputDefault
                  fullWidth
                  multiline
                  placeholder={t("support.writeReply")}
                  value={reply}
                  maxLength={TICKET_MESSAGE_MAX_LENGTH}
                  onChangeText={setReply}
                  style={styles.replyInput}
                />
                <Button
                  color="primary"
                  disabled={!canSend}
                  onPress={send}
                  style={styles.sendButton}
                >
                  {sending
                    ? tSettings("account.sending")
                    : t("support.sendReply")}
                </Button>
              </>
            )}
          </View>
        ) : null}
      </AppKeyboardAvoidingView>
    </SettingsScreen>
  );
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  messages: {
    padding: 16,
    gap: 12,
    flexGrow: 1,
  },
  centered: {
    textAlign: "center",
  },
  composer: {
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  closed: {
    alignItems: "center",
    gap: 8,
  },
  replyInput: {
    maxHeight: 140,
  },
  sendButton: {
    alignSelf: "flex-end",
  },
});
