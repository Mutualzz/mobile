import { ForumTagEmoji } from "@components/Forum/ForumTags";
import type { APIComponentEmoji } from "@mutualzz/types";

interface Props {
  emoji: APIComponentEmoji;
  size?: number;
}

export const ComponentEmoji = ({ emoji, size = 18 }: Props) => (
  <ForumTagEmoji
    emojiId={emoji.id ?? null}
    emojiName={emoji.id ? null : emoji.name}
    size={size}
  />
);
