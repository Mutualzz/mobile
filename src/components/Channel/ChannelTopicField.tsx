import { IconButton } from "@components/IconButton";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import type { Snowflake } from "@mutualzz/types";
import { Box } from "@mutualzz/ui-native";
import type { MentionEntity } from "@utils/markdown/mentionEntities";
import { ClockIcon, SmileyIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { useChannelFieldPickers } from "./useChannelFieldPickers";

interface Props {
  value: string;
  onChange: (value: string) => void;
  entities: MentionEntity[];
  onChangeEntities: (entities: MentionEntity[]) => void;
  channelId: Snowflake;
  spaceId?: Snowflake | null;
  minHeight?: number;
}

export const ChannelTopicField = ({
  value,
  onChange,
  entities,
  onChangeEntities,
  channelId,
  spaceId,
  minHeight,
}: Props) => {
  const { t } = useTranslation("chat");
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const { openEmojiPicker, openTimestampPicker } = useChannelFieldPickers({
    key: `channel-topic-${channelId}`,
    value,
    onChange,
    selection,
    onChangeSelection: setSelection,
    entities,
    onChangeEntities,
    spaceId,
  });

  return (
    <MarkdownInput
      paddingLeft={14}
      paddingRight={76}
      paddingTop={12}
      paddingBottom={12}
      value={value}
      onChange={onChange}
      entities={entities}
      onChangeEntities={onChangeEntities}
      selection={selection}
      onChangeSelection={setSelection}
      channelId={channelId}
      enableTagSuggestions
      endAdornmentTop={minHeight ? 8 : undefined}
      endAdornment={
        <Box style={styles.buttons}>
          <IconButton
            padding={4}
            onPress={openTimestampPicker}
            accessibilityLabel={t("composer.openTimestampPicker")}
            hitSlop={4}
          >
            <ClockIcon size={22} weight="fill" />
          </IconButton>
          <IconButton
            padding={4}
            onPress={openEmojiPicker}
            accessibilityLabel={t("composer.openEmojiPicker")}
            hitSlop={4}
          >
            <SmileyIcon size={22} weight="fill" />
          </IconButton>
        </Box>
      }
      style={minHeight ? { minHeight } : undefined}
    />
  );
};

const styles = StyleSheet.create({
  buttons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
});
