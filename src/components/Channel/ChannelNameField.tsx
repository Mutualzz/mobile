import { IconButton } from "@components/IconButton";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import type { Snowflake } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { SmileyIcon } from "phosphor-react-native";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { useChannelFieldPickers } from "./useChannelFieldPickers";

interface Props {
  label?: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  icon?: ReactNode;
  channelId?: Snowflake;
  spaceId?: Snowflake | null;
  onSubmit?: () => void;
  enableTagSuggestions?: boolean;
}

export const ChannelNameField = ({
  label,
  required,
  value,
  onChange,
  placeholder,
  autoFocus,
  icon,
  channelId,
  spaceId,
  onSubmit,
  enableTagSuggestions = true,
}: Props) => {
  const { t } = useTranslation("chat");
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const { openEmojiPicker } = useChannelFieldPickers({
    key: `channel-name-${channelId ?? spaceId ?? "new"}`,
    value,
    onChange,
    selection,
    onChangeSelection: setSelection,
    spaceId,
  });

  return (
    <Box style={styles.field}>
      {label ? (
        <Typography weight={500} level="body-sm">
          {label}
          {required ? (
            <Typography variant="plain" color="danger">
              {" *"}
            </Typography>
          ) : null}
        </Typography>
      ) : null}
      <MarkdownInput
        singleLine
        enableMentions={false}
        enableTagSuggestions={enableTagSuggestions}
        value={value}
        onChange={onChange}
        selection={selection}
        onChangeSelection={setSelection}
        placeholder={placeholder}
        autoFocus={autoFocus}
        startAdornment={icon}
        endAdornment={
          <IconButton
            padding={4}
            onPress={openEmojiPicker}
            accessibilityLabel={t("composer.openEmojiPicker")}
            hitSlop={4}
          >
            <SmileyIcon size={22} weight="fill" />
          </IconButton>
        }
        channelId={channelId}
        onSubmit={onSubmit}
        paddingLeft={icon ? 40 : 14}
        paddingRight={44}
        paddingTop={12}
        paddingBottom={12}
      />
    </Box>
  );
};

const styles = StyleSheet.create({
  field: {
    width: "100%",
    flexDirection: "column",
    gap: 4,
  },
});
