import { CustomStatusDisplay } from "@components/CustomStatus/CustomStatusDisplay";
import { UnicodeEmoji } from "@components/emojis/UnicodeEmoji";
import { useEmojiPickerPage } from "@components/Expression/EmojiPickerPage";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  STATUS_DURATION_OPTIONS,
  formatCustomStatusClearLabel,
  hasCustomStatusContent,
} from "@mutualzz/client";
import type { PresenceActivityEmoji } from "@mutualzz/types";
import { InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import { useScaledSquareSize } from "@utils/accessibilityLayout";
import { observer } from "mobx-react-lite";
import { CaretRightIcon, SmileyIcon } from "phosphor-react-native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet, View } from "react-native";

const MAX_CUSTOM_STATUS_LENGTH = 128;
const DEFAULT_DURATION_INDEX = 4;
const PREVIEW_AVATAR_SIZE = 40;
const CARET_SIZE = 16;

type DurationMs = number | null;

const durationLabelKey = (durationMs: DurationMs) =>
  durationMs == null ? "forever" : String(durationMs);

const EmojiPreview = observer(({ emoji }: { emoji: PresenceActivityEmoji }) => {
  const app = useAppStore();
  const emojiSize = useScaledSquareSize(22);

  if (emoji.id) {
    const expression = app.expressions.get(emoji.id);
    if (expression) {
      return (
        <Image
          source={{ uri: expression.url }}
          style={{ width: emojiSize, height: emojiSize }}
        />
      );
    }
  }

  return <UnicodeEmoji value={emoji.name} size={emojiSize} />;
});

interface DurationPageProps {
  selected: DurationMs;
  onSelect: (durationMs: DurationMs) => void;
}

const CustomStatusDurationPage = ({
  selected,
  onSelect,
}: DurationPageProps) => {
  const { t } = useTranslation("common");
  const page = useSheetPage();

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {STATUS_DURATION_OPTIONS.map((option) => (
            <SheetRow
              key={durationLabelKey(option.durationMs)}
              label={formatCustomStatusClearLabel(option.durationMs, t)}
              selectionRole="radio"
              checked={selected === option.durationMs}
              onPress={() => {
                onSelect(option.durationMs);
                page.pop();
              }}
            />
          ))}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

const CustomStatusPage = observer(() => {
  const { t } = useTranslation("common");
  const app = useAppStore();
  const { theme } = useTheme();
  const page = useSheetPage();
  const openEmojiPicker = useEmojiPickerPage();
  const [text, setText] = useState(() => app.customStatus.effectiveText);
  const [emoji, setEmoji] = useState<PresenceActivityEmoji | null>(
    () => app.customStatus.effectiveEmoji,
  );
  const [durationMs, setDurationMs] = useState<DurationMs>(
    () => STATUS_DURATION_OPTIONS[DEFAULT_DURATION_INDEX].durationMs,
  );

  const account = app.account;
  const trimmedText = text.trim();
  const hasDraft = hasCustomStatusContent(trimmedText, emoji);
  const canSave = hasDraft && trimmedText.length <= MAX_CUSTOM_STATUS_LENGTH;

  const save = () => {
    if (!canSave) return;
    if (durationMs == null) {
      app.gateway.clearScheduledCustomStatus();
      app.gateway.setCustomStatus(trimmedText, { persist: true, emoji });
    } else {
      app.gateway.scheduleCustomStatus({
        text: trimmedText,
        emoji,
        durationMs,
      });
    }
    page.pop();
  };

  const pickEmoji = () =>
    openEmojiPicker(t("customStatus.pickEmoji"), {
      onSelectEmoji: (pickerEmoji) => {
        setEmoji({ name: pickerEmoji.emoji });
        page.pop();
      },
      onSelectCustomEmoji: (expression) => {
        setEmoji({
          id: expression.id,
          name: expression.name,
          animated: expression.animated,
        });
        page.pop();
      },
    });

  const openDuration = () =>
    page.push(
      <CustomStatusDurationPage
        selected={durationMs}
        onSelect={setDurationMs}
      />,
      {
        key: "custom-status-duration",
        title: t("status.clearCustomAfter"),
      },
    );

  if (!account) return <SheetPage />;

  return (
    <SheetPage
      footer={
        <SheetFooter label={t("save")} disabled={!canSave} onPress={save} />
      }
    >
      <SheetSections>
        <Paper style={styles.preview}>
          <UserAvatar
            user={account}
            size={PREVIEW_AVATAR_SIZE}
            badge
            showInvisible
          />
          <View style={styles.previewText}>
            <Typography level="body-md" weight={600} truncate="single">
              {account.displayName}
            </Typography>
            {hasDraft ? (
              <CustomStatusDisplay
                text={trimmedText}
                emoji={emoji}
                level="body-sm"
                textColor="muted"
                truncate="single"
              />
            ) : (
              <Typography level="body-sm" textColor="muted" truncate="single">
                {t("customStatus.setPlaceholder")}
              </Typography>
            )}
          </View>
        </Paper>
        <SheetSection label={t("customStatus.label")}>
          <View style={styles.inputRow}>
            <IconButton
              variant="plain"
              padding={8}
              accessibilityLabel={t("customStatus.chooseEmoji")}
              accessibilityHint={
                emoji
                  ? t("customStatus.changeEmoji")
                  : t("customStatus.addEmoji")
              }
              onPress={pickEmoji}
            >
              {emoji ? (
                <EmojiPreview emoji={emoji} />
              ) : (
                <SmileyIcon size={22} color={theme.typography.colors.muted} />
              )}
            </IconButton>
            <InputDefault
              variant="plain"
              fullWidth
              autoFocus
              placeholder={t("customStatus.placeholder")}
              value={text}
              onChangeText={setText}
              maxLength={MAX_CUSTOM_STATUS_LENGTH}
              onSubmitEditing={save}
            />
          </View>
        </SheetSection>
        <SheetSection>
          <SheetRow
            label={t("status.clearCustomAfter")}
            end={
              <View style={styles.valueEnd}>
                <Typography level="body-sm" textColor="muted" truncate="single">
                  {formatCustomStatusClearLabel(durationMs, t)}
                </Typography>
                <CaretRightIcon
                  size={CARET_SIZE}
                  weight="bold"
                  color={theme.typography.colors.muted}
                />
              </View>
            }
            onPress={openDuration}
          />
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
});

export function useCustomStatusPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("common");

  return useCallback(
    () =>
      push(<CustomStatusPage />, {
        key: "custom-status",
        title: t("customStatus.title"),
      }),
    [push, t],
  );
}

const styles = StyleSheet.create({
  preview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 12,
  },
  previewText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  valueEnd: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 1,
  },
});
