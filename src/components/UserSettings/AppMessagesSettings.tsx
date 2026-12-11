import {
  SettingsActionRow,
  SettingsScroll,
  SettingsSection,
  SettingsSelectRow,
  SettingsSliderRow,
  SettingsStackSection,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import { QuickReactionEmojiSlots } from "@components/UserSettings/QuickReactionEmojiSlots";
import { Box, Typography } from "@mutualzz/ui-native";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import { useAppStore } from "@hooks/useStores";
import { clearRecentEmojisStorage } from "@hooks/useRecentEmojis";
import {
  messageDisplayLabelKey,
  timestampFormatLabelKey,
  type AccountSettingsPatch,
} from "@mutualzz/client";
import {
  CHAT_FONT_SCALE_MAX,
  CHAT_FONT_SCALE_MIN,
  CHAT_FONT_SCALE_STEP,
  MESSAGE_DISPLAY_OPTIONS,
  TIMESTAMP_FORMAT_OPTIONS,
  type MessageDisplay,
  type TimestampFormat,
} from "@mutualzz/types";
import { applyChatFontScale } from "@utils/chatFontScale";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const AppMessagesSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;
  const openPicker = useSettingsOptionSheet();

  if (!settings) return null;

  const patch = (next: Partial<AccountSettingsPatch>) => {
    settings.patchSettings(next);
    void settings.sync();
  };

  const messageDisplayLabel = (value: MessageDisplay) =>
    t(messageDisplayLabelKey(value));

  const timestampLabel = (value: TimestampFormat) =>
    t(timestampFormatLabelKey(value));

  const clearRecents = () => {
    void clearRecentEmojisStorage().then(() => {
      app.toasts.success(t("composer.clearRecentEmojisDone"));
    });
  };

  return (
    <SettingsScroll>
      <SettingsStackSection title={t("textAndChat.displayTitle")} first>
        <SettingsSection>
          <SettingsSelectRow
            title={t("textAndChat.messageDisplay")}
            description={t("textAndChat.messageDisplayDescription")}
            value={messageDisplayLabel(settings.messageDisplay)}
            onPress={() =>
              openPicker({
                key: "messages-display",
                title: t("textAndChat.messageDisplay"),
                caption: t("textAndChat.messageDisplayDescription"),
                options: MESSAGE_DISPLAY_OPTIONS.map((value) => ({
                  value,
                  label: messageDisplayLabel(value),
                })),
                selected: settings.messageDisplay,
                onSelect: (value) =>
                  patch({ messageDisplay: value as MessageDisplay }),
              })
            }
          />

          <SettingsSliderRow
            title={t("textAndChat.chatFontScale")}
            description={t("textAndChat.chatFontScaleDescription")}
            min={CHAT_FONT_SCALE_MIN}
            max={CHAT_FONT_SCALE_MAX}
            step={CHAT_FONT_SCALE_STEP}
            value={settings.chatFontScale}
            formatValueLabel={(value) => `${Math.round(value * 100)}%`}
            onPreviewChange={applyChatFontScale}
            onChange={(scale) => {
              applyChatFontScale(scale);
              patch({ chatFontScale: scale });
            }}
          />

          <SettingsSelectRow
            title={t("textAndChat.timestampFormat")}
            description={t("textAndChat.timestampFormatDescription")}
            value={timestampLabel(settings.timestampFormat)}
            onPress={() =>
              openPicker({
                key: "messages-timestamp",
                title: t("textAndChat.timestampFormat"),
                caption: t("textAndChat.timestampFormatDescription"),
                options: TIMESTAMP_FORMAT_OPTIONS.map((value) => ({
                  value,
                  label: timestampLabel(value),
                })),
                selected: settings.timestampFormat,
                onSelect: (value) =>
                  patch({ timestampFormat: value as TimestampFormat }),
              })
            }
          />

          <SettingsToggleRow
            title={t("textAndChat.showRoleColorsInMessages")}
            description={t("textAndChat.showRoleColorsInMessagesDescription")}
            checked={settings.showRoleColorsInMessages}
            onChange={(checked) => patch({ showRoleColorsInMessages: checked })}
          />

          <SettingsToggleRow
            title={t("textAndChat.showRoleIcons")}
            description={t("textAndChat.showRoleIconsDescription")}
            checked={settings.showRoleIcons}
            onChange={(checked) => patch({ showRoleIcons: checked })}
          />

          <SettingsToggleRow
            title={t("textAndChat.showTypingIndicators")}
            description={t("textAndChat.showTypingIndicatorsDescription")}
            checked={settings.showTypingIndicators}
            onChange={(checked) => patch({ showTypingIndicators: checked })}
          />

          <SettingsToggleRow
            title={t("textAndChat.showCustomTypingEmojis")}
            description={t("textAndChat.showCustomTypingEmojisDescription")}
            checked={settings.showCustomTypingEmojis}
            disabled={!settings.showTypingIndicators}
            onChange={(checked) => patch({ showCustomTypingEmojis: checked })}
          />

          <SettingsToggleRow
            title={t("textAndChat.confirmDeletes")}
            description={t("textAndChat.confirmDeletesDescription")}
            checked={app.confirmDeletes}
            onChange={(checked) => app.setConfirmDeletes(checked)}
          />
        </SettingsSection>
      </SettingsStackSection>

      <SettingsStackSection title={t("textAndChat.mediaTitle")}>
        <SettingsSection>
          <SettingsToggleRow
            title={t("textAndChat.showLinkEmbeds")}
            description={t("textAndChat.showLinkEmbedsDescription")}
            checked={settings.showLinkEmbeds}
            onChange={(checked) => patch({ showLinkEmbeds: checked })}
          />
          <SettingsToggleRow
            title={t("textAndChat.gifAutoplay")}
            description={t("textAndChat.gifAutoplayDescription")}
            checked={settings.gifAutoplay}
            onChange={(checked) => patch({ gifAutoplay: checked })}
          />
          <SettingsToggleRow
            title={t("textAndChat.revealAllSpoilers")}
            description={t("textAndChat.revealAllSpoilersDescription")}
            checked={settings.revealAllSpoilers}
            onChange={(checked) => patch({ revealAllSpoilers: checked })}
          />
        </SettingsSection>
      </SettingsStackSection>

      <SettingsStackSection title={t("composer.title")}>
        <SettingsSection>
          <Box style={{ gap: 5 }}>
            <Typography level="body-md" weight="bold">
              {t("composer.quickReactions")}
            </Typography>
            <QuickReactionEmojiSlots
              value={settings.quickReactionEmojis}
              onChange={(quickReactionEmojis) => patch({ quickReactionEmojis })}
            />
          </Box>
          <SettingsActionRow
            title={t("composer.clearRecentEmojis")}
            description={t("composer.clearRecentEmojisDescription")}
            actionLabel={t("composer.clearRecentEmojisAction")}
            onPress={clearRecents}
          />

          <SettingsToggleRow
            title={t("composer.showEmojiPicker")}
            description={t("composer.showEmojiPickerDescription")}
            checked={settings.showEmojiPicker}
            onChange={(checked) => patch({ showEmojiPicker: checked })}
          />

          <SettingsToggleRow
            title={t("composer.showGifPicker")}
            description={t("composer.showGifPickerDescription")}
            checked={settings.showGifPicker}
            onChange={(checked) => patch({ showGifPicker: checked })}
          />

          <SettingsToggleRow
            title={t("composer.showStickerPicker")}
            description={t("composer.showStickerPickerDescription")}
            checked={settings.showStickerPicker}
            onChange={(checked) => patch({ showStickerPicker: checked })}
          />

          <SettingsToggleRow
            title={t("composer.showMarkdownToolbar")}
            description={t("composer.showMarkdownToolbarDescription")}
            checked={settings.showMarkdownToolbar}
            onChange={(checked) => patch({ showMarkdownToolbar: checked })}
          />

          <SettingsToggleRow
            title={t("composer.replyWithMention")}
            description={t("composer.replyWithMentionDescription")}
            checked={settings.replyWithMention}
            onChange={(checked) => patch({ replyWithMention: checked })}
          />
          <SettingsToggleRow
            title={t("appearance.convertEmoticons")}
            description={t("appearance.convertEmoticonsDescription")}
            checked={settings.convertEmoticons}
            onChange={(checked) => patch({ convertEmoticons: checked })}
          />
        </SettingsSection>
      </SettingsStackSection>
    </SettingsScroll>
  );
});
