import type { AppStore } from "@stores/App.store";
import type { Snowflake } from "@mutualzz/types";
import { findCustomEmojiByLabel } from "@utils/expressions";
import { expandCustomEmojiShortcodes } from "@utils/markdown/composerQueries";
import {
  entitiesToRawMarkdown,
  type MentionEntity,
} from "@utils/markdown/mentionEntities";

export const channelFieldToRawMarkdown = (
  app: AppStore,
  text: string,
  entities: MentionEntity[],
  spaceId?: Snowflake | null,
) =>
  expandCustomEmojiShortcodes(entitiesToRawMarkdown(text, entities), (name) =>
    findCustomEmojiByLabel(
      app.expressions.all,
      name,
      app.account?.id ?? "",
      spaceId ? app.spaces.get(spaceId)?.members.me : null,
      null,
      app.spaces.all.map((space) => space.id),
    ),
  );
