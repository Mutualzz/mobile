import { useAppStore } from "@hooks/useStores";
import { Box, Typography } from "@mutualzz/ui-native";
import { UserTypingTrio } from "@components/UserTypingTrio";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { interpolateNodes, nameToken } from "@utils/interpolateNodes";
import {
  resolveNameStyle,
  UserDisplayName,
} from "@components/User/UserDisplayName";

interface Props {
  channelId: string;
}

export const TypingIndicator = observer(({ channelId }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const users = app.typing.getUsersTyping(channelId);

  if (app.settings?.showTypingIndicators === false) {
    return null;
  }

  if (users.length === 0) return null;

  const typingSpaceId = app.channels.get(channelId)?.spaceId;
  const typingSpace = typingSpaceId ? app.spaces.get(typingSpaceId) : undefined;

  const styledNames = users.slice(0, 2).map((user) => {
    const member = typingSpace?.members.get(user.id);
    return (
      <Box
        key={user.id}
        style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
      >
        <UserTypingTrio
          user={user}
          member={member}
          emojiSize={16}
          dotSize={5}
        />
        <UserDisplayName
          userId={user.id}
          nameStyle={resolveNameStyle(member, user)}
          level="body-xs"
          textColor="muted"
        >
          {user.displayName}
        </UserDisplayName>
      </Box>
    );
  });

  const template =
    users.length === 1
      ? t("typing.one", { name: nameToken(0) })
      : users.length === 2
        ? t("typing.two", { name1: nameToken(0), name2: nameToken(1) })
        : t("typing.many", {
            name1: nameToken(0),
            name2: nameToken(1),
          });

  const text = interpolateNodes(template, styledNames, (part) => (
    <Typography level="body-xs" textColor="muted">
      {part}
    </Typography>
  ));

  return (
    <Box
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 6,
        flexShrink: 0,
      }}
    >
      {text}
    </Box>
  );
});
