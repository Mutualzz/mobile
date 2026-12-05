import {
  type APISupportMessage,
  type APISupportUser,
  CDNRoutes,
  ImageFormat,
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { REST } from "@stores/REST.store";
import dayjs from "dayjs";
import { Image } from "expo-image";
import { LifebuoyIcon } from "phosphor-react-native";
import { StyleSheet, View } from "react-native";

interface Props {
  messages: APISupportMessage[];
  viewer: "user" | "staff";
  getAuthorName: (message: APISupportMessage) => string;
}

const GROUP_WINDOW_MINUTES = 5;
const AVATAR_SIZE = 34;

const buildAvatarUrl = (author: APISupportUser) =>
  author.avatar
    ? REST.makeCDNUrl(
        CDNRoutes.userAvatar(author.id, author.avatar, ImageFormat.WebP, 128),
      )
    : null;

const isSameGroup = (
  message: APISupportMessage,
  previous?: APISupportMessage,
) =>
  !!previous &&
  previous.isStaff === message.isStaff &&
  previous.author.id === message.author.id &&
  dayjs(message.createdAt).diff(previous.createdAt, "minute") <
    GROUP_WINDOW_MINUTES;

const AuthorAvatar = ({
  author,
  support,
}: {
  author: APISupportUser;
  support: boolean;
}) => {
  const { theme } = useTheme();
  const avatarUrl = support ? null : buildAvatarUrl(author);
  const tintColor = support
    ? theme.colors.primary
    : theme.typography.colors.primary;

  if (avatarUrl)
    return <Image source={{ uri: avatarUrl }} style={styles.avatar} />;

  return (
    <View
      style={[
        styles.avatar,
        styles.avatarFallback,
        {
          backgroundColor: formatColor(tintColor, {
            alpha: support ? 22 : 10,
            format: "hexa",
          }),
        },
      ]}
    >
      {support ? (
        <LifebuoyIcon
          size={19}
          weight="fill"
          color={String(theme.colors.primary)}
        />
      ) : (
        <Typography level="body-sm" weight={700}>
          {(author.globalName || author.username).slice(0, 1).toUpperCase()}
        </Typography>
      )}
    </View>
  );
};

export const TicketMessages = ({ messages, viewer, getAuthorName }: Props) => {
  const { theme } = useTheme();

  return (
    <View>
      {messages.map((message, index) => {
        const grouped = isSameGroup(message, messages[index - 1]);
        const own = message.isStaff === (viewer === "staff");
        const supportIdentity = message.isStaff && viewer === "user";

        return (
          <View
            key={message.id}
            style={[
              styles.message,
              {
                flexDirection: own ? "row-reverse" : "row",
                marginTop: index === 0 ? 0 : grouped ? 4 : 18,
              },
            ]}
          >
            <View style={styles.avatarSlot}>
              {grouped ? null : (
                <AuthorAvatar
                  author={message.author}
                  support={supportIdentity}
                />
              )}
            </View>
            <View
              style={[
                styles.content,
                { alignItems: own ? "flex-end" : "flex-start" },
              ]}
            >
              {grouped ? null : (
                <Typography level="body-xs" textColor="muted">
                  <Typography level="body-xs" textColor="muted" weight={700}>
                    {getAuthorName(message)}
                  </Typography>
                  {" · "}
                  {dayjs(message.createdAt).format("MMM D, h:mm A")}
                </Typography>
              )}
              <View
                style={[
                  styles.bubble,
                  {
                    backgroundColor: own
                      ? formatColor(theme.colors.primary, {
                          alpha: 20,
                          format: "hexa",
                        })
                      : formatColor(theme.typography.colors.primary, {
                          alpha: 8,
                          format: "hexa",
                        }),
                  },
                ]}
              >
                <Typography level="body-md" selectable>
                  {message.body}
                </Typography>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  message: {
    alignItems: "flex-start",
    gap: 10,
  },
  avatarSlot: {
    width: AVATAR_SIZE,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  avatarFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  bubble: {
    maxWidth: "88%",
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 14,
  },
});
