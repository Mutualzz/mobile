import { Button } from "@components/Button";
import { AppKeyboardAvoidingView } from "@components/Keyboard";
import {
  TICKET_MESSAGE_MAX_LENGTH,
  TICKET_SUBJECT_MAX_LENGTH,
  ticketCategories,
  ticketCategoryIcons,
} from "@components/Support/supportTickets";
import { useCreateTicket } from "@components/Support/useSupportTickets";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppNavigation } from "@hooks/useAppNavigation";
import type { SupportTicketCategory } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

const CategoryTile = ({
  category,
  selected,
  onSelect,
}: {
  category: SupportTicketCategory;
  selected: boolean;
  onSelect: (category: SupportTicketCategory) => void;
}) => {
  const { t } = useTranslation("common");
  const { theme } = useTheme();
  const CategoryIcon = ticketCategoryIcons[category];
  const primary = theme.colors.primary;
  const typographyPrimary = theme.typography.colors.primary;

  return (
    <Pressable
      onPress={() => onSelect(category)}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      style={({ pressed }) => [
        styles.tile,
        {
          backgroundColor: selected
            ? formatColor(primary, { alpha: 18, format: "hexa" })
            : formatColor(typographyPrimary, {
                alpha: pressed ? 10 : 6,
                format: "hexa",
              }),
          borderWidth: selected ? 2 : 1,
          borderColor: selected
            ? String(primary)
            : formatColor(typographyPrimary, { alpha: 12, format: "hexa" }),
        },
      ]}
    >
      <CategoryIcon
        size={20}
        weight={selected ? "fill" : "regular"}
        color={String(selected ? primary : theme.typography.colors.secondary)}
      />
      <Typography level="body-sm" weight={selected ? 700 : 500}>
        {t(`support.categories.${category}`)}
      </Typography>
    </Pressable>
  );
};

export default observer(function NewSupportTicketScreen() {
  const { t } = useTranslation("common");
  const { navigate } = useAppNavigation();
  const [category, setCategory] = useState<SupportTicketCategory>("account");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const { mutate: createTicket, isPending: creating } = useCreateTicket(
    (ticket) =>
      navigate(
        {
          pathname: "/settings/support/[ticketId]",
          params: { ticketId: ticket.id },
        },
        { replace: true },
      ),
  );

  const canSubmit = !creating && !!subject.trim() && !!message.trim();

  const submit = () => {
    if (!canSubmit) return;
    createTicket({
      category,
      subject: subject.trim(),
      message: message.trim(),
    });
  };

  return (
    <SettingsScreen title={t("support.newTicket")} contentStyle={styles.flex}>
      <AppKeyboardAvoidingView>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.field}>
            <Typography level="body-sm" weight={600}>
              {t("support.category")}
            </Typography>
            <View accessibilityRole="radiogroup" style={styles.tiles}>
              {ticketCategories.map((value) => (
                <CategoryTile
                  key={value}
                  category={value}
                  selected={value === category}
                  onSelect={setCategory}
                />
              ))}
            </View>
          </View>

          <View style={styles.field}>
            <Typography level="body-sm" weight={600}>
              {t("support.subjectPlaceholder")}
            </Typography>
            <InputDefault
              fullWidth
              value={subject}
              maxLength={TICKET_SUBJECT_MAX_LENGTH}
              onChangeText={setSubject}
              accessibilityLabel={t("support.subjectPlaceholder")}
            />
          </View>

          <View style={styles.field}>
            <Typography level="body-sm" weight={600}>
              {t("support.describeIssue")}
            </Typography>
            <InputDefault
              fullWidth
              multiline
              value={message}
              maxLength={TICKET_MESSAGE_MAX_LENGTH}
              onChangeText={setMessage}
              accessibilityLabel={t("support.describeIssue")}
              style={styles.message}
            />
          </View>

          <Button color="primary" disabled={!canSubmit} onPress={submit}>
            {creating ? t("report.submitting") : t("support.submitTicket")}
          </Button>
        </ScrollView>
      </AppKeyboardAvoidingView>
    </SettingsScreen>
  );
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 20,
    padding: 20,
  },
  field: {
    gap: 8,
  },
  tiles: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tile: {
    flexGrow: 1,
    flexBasis: "45%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
  },
  message: {
    minHeight: 160,
    textAlignVertical: "top",
  },
});
