import { Button } from "@components/Button";
import { SupportFaq } from "@components/Support/SupportFaq";
import { TicketRow } from "@components/Support/TicketRow";
import { isTicketPending } from "@components/Support/supportTickets";
import { useSupportTickets } from "@components/Support/useSupportTickets";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { openExternalLink } from "@utils/openExternalLink";
import { observer } from "mobx-react-lite";
import { ChatsCircleIcon, PlusIcon } from "phosphor-react-native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

const SUPPORT_EMAIL = "contact@mutualzz.com";

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <View style={styles.section}>
    <Typography level="title-md" weight={700}>
      {title}
    </Typography>
    {children}
  </View>
);

export default observer(function SupportSettings() {
  const { t } = useTranslation("common");
  const { t: tSettings } = useTranslation("settings");
  const app = useAppStore();
  const { theme } = useTheme();
  const { navigate } = useAppNavigation();
  const { data: tickets = [] } = useSupportTickets(!!app.token);
  const pendingTicket = tickets.find((ticket) =>
    isTicketPending(ticket.status),
  );

  return (
    <SettingsScreen
      title={tSettings("helpAndSupport")}
      contentStyle={styles.flex}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Typography level="h3" style={styles.centered}>
            {t("support.pageTitle")}
          </Typography>
          <Typography
            level="body-md"
            textColor="secondary"
            style={[styles.centered, styles.intro]}
          >
            {t("support.pageIntro")}
          </Typography>
          <View style={styles.heroActions}>
            <Button
              color="primary"
              startDecorator={<PlusIcon weight="bold" size={16} />}
              onPress={() => navigate("/settings/support/new")}
            >
              {t("support.newTicket")}
            </Button>
            <Button
              variant="soft"
              startDecorator={<ChatsCircleIcon size={16} />}
              onPress={() => navigate("/settings/support/tickets")}
            >
              {t("support.myTickets")}
            </Button>
          </View>
        </View>

        {pendingTicket ? (
          <Section title={t("support.yourOpenTicket")}>
            <View
              style={{
                borderRadius: 12,
                backgroundColor: formatColor(theme.typography.colors.primary, {
                  alpha: 6,
                  format: "hexa",
                }),
              }}
            >
              <TicketRow
                ticket={pendingTicket}
                statusLabel={t(`support.status.${pendingTicket.status}`)}
                caption={t(`support.categories.${pendingTicket.category}`)}
                onPress={() =>
                  navigate({
                    pathname: "/settings/support/[ticketId]",
                    params: { ticketId: pendingTicket.id },
                  })
                }
              />
            </View>
          </Section>
        ) : null}

        <Section title={t("support.faq")}>
          <SupportFaq />
        </Section>

        <View style={styles.footer}>
          <Typography level="body-sm" textColor="muted" style={styles.centered}>
            {t("support.contactEmailLoggedIn", { email: SUPPORT_EMAIL })}
          </Typography>
          <View style={styles.footerLinks}>
            <Button
              size="sm"
              variant="plain"
              color="neutral"
              onPress={() =>
                void openExternalLink(app, "https://mutualzz.com/privacy")
              }
            >
              {t("support.privacyPolicy")}
            </Button>
            <Button
              size="sm"
              variant="plain"
              color="neutral"
              onPress={() =>
                void openExternalLink(app, "https://mutualzz.com/tos")
              }
            >
              {t("support.termsOfService")}
            </Button>
          </View>
        </View>
      </ScrollView>
    </SettingsScreen>
  );
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 32,
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 32,
  },
  hero: {
    alignItems: "center",
    gap: 12,
  },
  centered: {
    textAlign: "center",
  },
  intro: {
    maxWidth: 460,
  },
  heroActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
    marginTop: 8,
  },
  section: {
    gap: 12,
  },
  footer: {
    alignItems: "center",
    gap: 6,
  },
  footerLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
  },
});
