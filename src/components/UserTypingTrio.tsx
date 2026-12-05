import { TypingTrio } from "@components/TypingTrio";
import { useAppStore } from "@hooks/useStores";
import { Box, useTheme } from "@mutualzz/ui-native";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { User } from "@stores/objects/User";
import { resolveTypingEmojis } from "@utils/typingEmojis";
import { observer } from "mobx-react-lite";

interface UserTypingTrioProps {
  user: User | null | undefined;
  member?: SpaceMember | null;
  emojiSize?: number;
  dotSize?: number;
}

export const UserTypingTrio = observer(
  ({ user, member, emojiSize = 14, dotSize = 4 }: UserTypingTrioProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const resolved = resolveTypingEmojis(
      user,
      member,
      app.settings?.showCustomTypingEmojis ?? true,
    );

    return (
      <Box
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 3,
          flexShrink: 0,
        }}
      >
        <TypingTrio
          emojis={resolved?.emojis ?? null}
          animation={resolved?.animation}
          emojiSize={emojiSize}
          dotSize={dotSize}
          dotColor={theme.typography.colors.muted}
        />
      </Box>
    );
  },
);
