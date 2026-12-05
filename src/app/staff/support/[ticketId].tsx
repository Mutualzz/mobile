import { Button } from "@components/Button";
import { AppKeyboardAvoidingView } from "@components/Keyboard";
import { Screen } from "@components/Screen/Screen";
import { ListSkeleton } from "@components/Skeletons";
import { StaffHeader } from "@components/Staff/StaffHeader";
import { StaffTicketDetails } from "@components/Staff/support/StaffTicketDetails";
import {
  useStaffTicket,
  useStaffTicketReply,
} from "@components/Staff/support/useStaffTickets";
import { TicketMessages } from "@components/Support/TicketMessages";
import {
  isTicketPending,
  TICKET_MESSAGE_MAX_LENGTH,
} from "@components/Support/supportTickets";
import { useTicketDraft } from "@components/Support/useTicketDraft";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { formatColor } from "@mutualzz/ui-core";
import { InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import { useLocalSearchParams } from "expo-router";
import { observer } from "mobx-react-lite";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

export default observer(function StaffTicketScreen() {
  const { t } = useTranslation("staff");
  const { theme } = useTheme();
  const { isStaff } = useRequireStaffAccess();
  const { ticketId = "" } = useLocalSearchParams<{ ticketId: string }>();
  const scrollRef = useRef<ScrollView>(null);
  const [draft, setDraft] = useTicketDraft(`staff:${ticketId}`);

  const { data: ticket, isError } = useStaffTicket(ticketId, isStaff);
  const { mutate: sendReply, isPending: sending } = useStaffTicketReply(
    ticketId,
    () => setDraft(""),
  );

  if (!isStaff) return null;

  const canSend = !sending && !!draft.trim();

  return (
    <Screen style={styles.screen}>
      <StaffHeader
        title={ticket?.subject ?? t("nav.support")}
        showBack
        backHref="/staff/support"
        backLabel={t("nav.support")}
      />
      {!ticket ? (
        isError ? (
          <Typography level="body-sm" textColor="muted" style={styles.centered}>
            {t("support.loadFailed")}
          </Typography>
        ) : (
          <View style={styles.loading}>
            <ListSkeleton
              label={t("support.loadingTicket")}
              count={4}
              lines={3}
              leading="avatar"
            />
          </View>
        )
      ) : (
        <AppKeyboardAvoidingView>
          <ScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() =>
              scrollRef.current?.scrollToEnd({ animated: false })
            }
          >
            <StaffTicketDetails ticket={ticket} />
            <View style={styles.messages}>
              <TicketMessages
                messages={ticket.messages}
                viewer="staff"
                getAuthorName={(message) => {
                  const name =
                    message.author.globalName || message.author.username;
                  return message.isStaff
                    ? `${name} (${t("support.staff")})`
                    : name;
                }}
              />
            </View>
          </ScrollView>
          {isTicketPending(ticket.status) ? (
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
              <InputDefault
                fullWidth
                multiline
                placeholder={t("support.replyPlaceholder")}
                value={draft}
                maxLength={TICKET_MESSAGE_MAX_LENGTH}
                onChangeText={setDraft}
                style={styles.replyInput}
              />
              <Button
                color="primary"
                disabled={!canSend}
                onPress={() => sendReply(draft.trim())}
                style={styles.sendButton}
              >
                {sending ? t("support.sending") : t("support.sendReply")}
              </Button>
            </View>
          ) : null}
        </AppKeyboardAvoidingView>
      )}
    </Screen>
  );
});

const styles = StyleSheet.create({
  screen: {
    flexDirection: "column",
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
  },
  messages: {
    padding: 16,
  },
  loading: {
    padding: 16,
  },
  centered: {
    textAlign: "center",
    padding: 24,
  },
  composer: {
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  replyInput: {
    maxHeight: 140,
  },
  sendButton: {
    alignSelf: "flex-end",
  },
});
