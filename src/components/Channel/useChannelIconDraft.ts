import type { Snowflake } from "@mutualzz/types";
import { useCallback, useState } from "react";

export type ChannelIconChange =
  | { type: "image"; uri: string; mime: string }
  | { type: "emoji"; emojiId: Snowflake | null; emojiName: string | null }
  | { type: "remove" };

export const useChannelIconDraft = () => {
  const [change, setChange] = useState<ChannelIconChange | null>(null);
  const [rounded, setRounded] = useState(false);

  const select = useCallback((nextChange: ChannelIconChange | null) => {
    setChange(nextChange);
    setRounded(false);
  }, []);

  const appendTo = (formData: FormData) => {
    if (change?.type === "emoji") {
      if (change.emojiId) formData.append("iconEmojiId", change.emojiId);
      if (change.emojiName) formData.append("iconEmojiName", change.emojiName);
    }
    if (change?.type !== "image") return;

    formData.append("icon", {
      uri: change.uri,
      type: change.mime,
      name: "channel-icon.png",
    } as unknown as Blob);
    if (rounded) formData.append("rounded", "true");
  };

  return { change, select, appendTo, rounded, setRounded };
};

export type ChannelIconDraft = ReturnType<typeof useChannelIconDraft>;
