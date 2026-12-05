import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheet } from "@hooks/useSheet";
import type { APIMessageReaction } from "@mutualzz/types";
import { Skeleton, Typography } from "@mutualzz/ui-native";
import type { Message } from "@stores/objects/Message";
import { getEmoji } from "@utils/emojis";
import { useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { MessageReactionEmoji } from "./MessageReactionEmoji";

const REACTION_USER_LIMIT = 3;
const EMOJI_SIZE = 40;

function reactionEmojiLabel(reaction: APIMessageReaction) {
  const shortcode =
    reaction.emoji.type === "unicode"
      ? getEmoji(reaction.emoji.value)?.shortcodes?.[0]
      : reaction.emoji.expression.name;
  if (shortcode) return `:${shortcode}:`;
  return reaction.emoji.type === "unicode" ? reaction.emoji.value : "";
}

function formatNameList(names: string[], language: string) {
  if (typeof Intl.ListFormat === "function") {
    return new Intl.ListFormat(language, { type: "conjunction" }).format(names);
  }
  return names.join(", ");
}

interface ReactionUsersPageProps {
  message: Message;
  reaction: APIMessageReaction;
}

const ReactionUsersPage = observer(
  ({ message, reaction }: ReactionUsersPageProps) => {
    const { t, i18n } = useTranslation("chat");
    const reactionKey =
      reaction.emoji.type === "unicode"
        ? reaction.emoji.value
        : reaction.emoji.expression.id;

    const { data: users } = useQuery({
      queryKey: ["reaction-users", message.id, reactionKey, reaction.count],
      queryFn: () =>
        message.fetchReactionUsers(reaction.emoji, REACTION_USER_LIMIT),
    });

    const names = (users ?? []).map(
      (user) =>
        message.space?.members.peek(user.id)?.displayName ??
        (user.globalName || user.username),
    );
    const remaining = reaction.count - names.length;
    const emoji = reactionEmojiLabel(reaction);
    const text =
      remaining > 0
        ? t("message.reactedByMore", {
            names: names.join(", "),
            count: remaining,
            emoji,
          })
        : t("message.reactedBy", {
            names: formatNameList(names, i18n.language),
            emoji,
          });

    return (
      <SheetPage>
        <View style={styles.row}>
          <MessageReactionEmoji emoji={reaction.emoji} size={EMOJI_SIZE} />
          <View style={styles.text}>
            {users ? (
              <Typography level="body-sm">{text}</Typography>
            ) : (
              <Skeleton lines={2} />
            )}
          </View>
        </View>
      </SheetPage>
    );
  },
);

export function useReactionUsersPage() {
  const { open } = useSheet();

  return useCallback(
    (message: Message, reaction: APIMessageReaction) => {
      open(<ReactionUsersPage message={message} reaction={reaction} />, {
        key: `reaction-users-${message.id}`,
        title: reactionEmojiLabel(reaction),
      });
    },
    [open],
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
});
