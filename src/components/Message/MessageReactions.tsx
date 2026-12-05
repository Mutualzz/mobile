import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Message } from "@stores/objects/Message";
import { getEmoji } from "@utils/emojis";
import { useScaledReactionChipStyle } from "@utils/accessibilityLayout";
import { observer } from "mobx-react-lite";
import { Pressable } from "react-native";
import { MessageReactionEmoji } from "./MessageReactionEmoji";
import { useReactionUsersPage } from "./ReactionUsersPage";

interface Props {
  message: Message;
}

export const MessageReactions = observer(({ message }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const chipStyle = useScaledReactionChipStyle();
  const openReactionUsers = useReactionUsersPage();
  const activeBorder = theme.colors.primary;
  const activeBackground = formatColor(theme.colors.primary, {
    alpha: 18,
    format: "hexa",
  });
  const inactiveBorder = formatColor(theme.colors.neutral, {
    alpha: 24,
    format: "hexa",
  });
  const inactiveBackground = formatColor(theme.colors.surface, {
    alpha: 80,
    format: "hexa",
  });

  if (message.editing) return null;

  return (
    <Box
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 6,
        marginTop: 6,
      }}
    >
      {message.reactions.map((reaction) => {
        const emojiName =
          reaction.emoji.type === "unicode"
            ? (getEmoji(reaction.emoji.value)?.shortcodes?.[0] ??
              reaction.emoji.value)
            : (app.expressions.get(reaction.emoji.expression.id)?.name ??
              "custom emoji");

        return (
          <Pressable
            key={
              reaction.emoji.type === "unicode"
                ? reaction.emoji.value
                : reaction.emoji.expression.id
            }
            onPress={() => void message.toggleReaction(reaction.emoji)}
            onLongPress={() => openReactionUsers(message, reaction)}
            delayLongPress={350}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`${emojiName}, ${reaction.count}`}
            accessibilityState={{ selected: reaction.me }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              borderRadius: 8,
              ...chipStyle,
              borderWidth: 1,
              borderColor: reaction.me ? activeBorder : inactiveBorder,
              backgroundColor: reaction.me
                ? activeBackground
                : inactiveBackground,
            }}
          >
            <MessageReactionEmoji emoji={reaction.emoji} />
            <Typography
              level="body-xs"
              textColor={reaction.me ? "primary" : "muted"}
            >
              {reaction.count}
            </Typography>
          </Pressable>
        );
      })}
    </Box>
  );
});
