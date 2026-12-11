import { ChatHeader, ChatHeaderAction } from "@components/Chat/ChatHeader";
import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { IconButton } from "@components/IconButton";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import {
  DetailsBase,
  MessageBase,
  MessageContent,
  MessageContentText,
  MessageInfo,
  MessageRow,
  ReplyAuthorName,
  ReplyConnectorArea,
  ReplyConnectorLine,
  ReplyContent,
  ReplyContentText,
  ReplySection,
} from "@components/Message/MessageBase";
import { MessageDateSeparator } from "@components/Message/MessageDateSeparator";
import { Paper } from "@components/Paper";
import { ChannelType } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import dayjs from "dayjs";
import {
  ListIcon,
  MagnifyingGlassIcon,
  PaperPlaneTiltIcon,
  PlusIcon,
  PushPinIcon,
  SmileyIcon,
  UsersIcon,
} from "phosphor-react-native";
import { useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { PreviewAuthorName, PreviewAvatar, PreviewName } from "./PreviewParts";
import type { PreviewPeople, PreviewPerson } from "./usePreviewData";

const MOCK_ACCENT = "#8b5cf6";
const MOCK_CODE_SNIPPET = `--accent: ${MOCK_ACCENT};\n--surface: #1e1f22;`;
const MOCK_FONT_URL = "https://fonts.bunny.net/family/rubik";

const MOCK_REACTIONS = [
  { value: "🎨", count: 3, mine: true },
  { value: "🔥", count: 1, mine: false },
];

interface MockReply {
  person: PreviewPerson;
  content: string;
}

interface MockMessageProps {
  person: PreviewPerson;
  time: string;
  content: string;
  mentionsYou?: boolean;
  reply?: MockReply;
  grouped?: boolean;
  failed?: boolean;
  children?: ReactNode;
}

const MockMessage = ({
  person,
  time,
  content,
  mentionsYou,
  reply,
  grouped,
  failed,
  children,
}: MockMessageProps) => {
  const { theme } = useTheme();

  return (
    <MessageBase header={!grouped} highlight={mentionsYou}>
      {reply && !grouped ? (
        <ReplySection>
          <ReplyConnectorArea>
            <ReplyConnectorLine />
          </ReplyConnectorArea>
          <ReplyContent>
            <PreviewAvatar person={reply.person} size={20} />
            <ReplyAuthorName>
              <PreviewName
                person={reply.person}
                level="body-xs"
                textColor="muted"
              />
            </ReplyAuthorName>
            <ReplyContentText>
              <Typography level="body-xs" textColor="muted" truncate="single">
                {reply.content}
              </Typography>
            </ReplyContentText>
          </ReplyContent>
        </ReplySection>
      ) : null}
      <MessageRow header={!grouped}>
        <MessageInfo>
          {grouped ? null : <PreviewAvatar person={person} size={36} />}
        </MessageInfo>
        <MessageContent>
          {grouped ? null : (
            <Box style={styles.authorRow}>
              <PreviewAuthorName person={person} />
              <Typography level="body-sm" textColor="muted">
                ·
              </Typography>
              <DetailsBase style={styles.details}>
                <Typography level="body-xs" textColor="muted">
                  {time}
                </Typography>
              </DetailsBase>
            </Box>
          )}
          <MessageContentText failed={failed}>
            <MarkdownRenderer
              variant="plain"
              textColor={failed ? theme.colors.danger : "primary"}
              value={content}
            />
          </MessageContentText>
          {children}
        </MessageContent>
      </MessageRow>
    </MessageBase>
  );
};

const ReactionPills = () => {
  const { theme } = useTheme();

  return (
    <View style={styles.reactions}>
      {MOCK_REACTIONS.map((reaction) => (
        <View
          key={reaction.value}
          style={[
            styles.reactionPill,
            {
              borderColor: reaction.mine
                ? formatColor(theme.colors.primary)
                : formatColor(theme.colors.neutral, {
                    alpha: 24,
                    format: "hexa",
                  }),
              backgroundColor: reaction.mine
                ? formatColor(theme.colors.primary, {
                    alpha: 18,
                    format: "hexa",
                  })
                : formatColor(theme.colors.surface, {
                    alpha: 80,
                    format: "hexa",
                  }),
            },
          ]}
        >
          <Typography level="body-sm">{reaction.value}</Typography>
          <Typography
            level="body-xs"
            textColor={reaction.mine ? "primary" : "muted"}
          >
            {reaction.count}
          </Typography>
        </View>
      ))}
    </View>
  );
};

const MockEmbed = ({ embossed }: { embossed: boolean }) => {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();

  return (
    <Paper
      variant={embossed ? "elevation" : "outlined"}
      elevation={embossed ? 3 : 0}
      style={[
        styles.embed,
        {
          borderLeftWidth: 4,
          borderLeftColor: formatColor(theme.colors.primary),
        },
      ]}
    >
      <Typography level="body-xs" textColor="secondary" truncate="single">
        {t("themeCreator.mock.embed.siteName")}
      </Typography>
      <Typography weight={700} color="info" variant="plain">
        {t("themeCreator.mock.embed.title")}
      </Typography>
      <Typography level="body-sm" textColor="secondary" numberOfLines={3}>
        {t("themeCreator.mock.embed.description")}
      </Typography>
    </Paper>
  );
};

interface Props {
  embossed: boolean;
  people: PreviewPeople;
  channelName: string;
  topic: string;
  bottomInset?: number;
}

export const MockChat = ({
  embossed,
  people,
  channelName,
  topic,
  bottomInset = 0,
}: Props) => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const { theme } = useTheme();
  const messagesRef = useRef<ScrollView>(null);
  const hasWallpaper = Boolean(theme.backgroundImageUrl);
  const elevation = embossed ? 2 : 0;
  const surfaceVariant = embossed ? "elevation" : "outlined";
  const time = dayjs().hour(12).minute(30).format("h:mm A");

  const announcementContent = [
    `## ${t("themeCreator.mock.messages.announcement")}`,
    `- ${t("themeCreator.mock.messages.announcementFirst")}`,
    `- ${t("themeCreator.mock.messages.announcementSecond")}`,
  ].join("\n");
  const quoteContent = [
    `> ${t("themeCreator.mock.messages.first")}`,
    t("themeCreator.mock.messages.third", {
      spoiler: `||${t("themeCreator.mock.messages.thirdSpoiler")}||`,
    }),
  ].join("\n");
  const codeContent = [
    t("themeCreator.mock.messages.fourth", { accent: `\`${MOCK_ACCENT}\`` }),
    "```css",
    MOCK_CODE_SNIPPET,
    "```",
  ].join("\n");

  return (
    <Paper
      surfaceRole={hasWallpaper ? "content" : undefined}
      variant={surfaceVariant}
      elevation={hasWallpaper ? 0 : elevation}
      style={styles.panel}
    >
      <ChatHeader
        title={
          <MarkdownRenderer
            role="label"
            level="label-sm"
            textStyle={{ fontWeight: "700" }}
            value={channelName}
          />
        }
        subtitle={
          topic ? (
            <MarkdownRenderer
              role="channel"
              level="body-xs"
              textColor="muted"
              value={topic}
            />
          ) : null
        }
        leading={
          <IconButton padding={6} accessibilityElementsHidden>
            <ListIcon weight="bold" />
          </IconButton>
        }
        icon={<ChannelIcon type={ChannelType.Text} size={16} />}
        actions={
          <>
            <ChatHeaderAction
              label={tChat("header.search")}
              icon={<MagnifyingGlassIcon weight="bold" />}
            />
            <ChatHeaderAction
              label={tChat("header.pins")}
              icon={<PushPinIcon weight="fill" />}
            />
            <ChatHeaderAction
              label={tChat("header.memberList.show")}
              icon={<UsersIcon weight="fill" />}
            />
          </>
        }
      />

      <ScrollView
        ref={messagesRef}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        onContentSizeChange={() =>
          messagesRef.current?.scrollToEnd({ animated: false })
        }
      >
        <MessageDateSeparator date={new Date()} />
        <MockMessage
          person={people.charlie}
          time={time}
          content={announcementContent}
        />
        <MockMessage
          person={people.alice}
          time={time}
          content={t("themeCreator.mock.messages.first")}
        >
          <ReactionPills />
        </MockMessage>
        <MockMessage
          person={people.bob}
          time={time}
          content={`${t("themeCreator.mock.messages.second")} ${MOCK_FONT_URL}`}
          mentionsYou
          reply={{
            person: people.alice,
            content: t("themeCreator.mock.messages.first"),
          }}
        >
          <MockEmbed embossed={embossed} />
        </MockMessage>
        <MessageBase header system>
          <MessageInfo>
            <PushPinIcon
              size={18}
              weight="fill"
              color={formatColor(theme.typography.colors.muted)}
            />
          </MessageInfo>
          <MessageContent>
            <Typography level="body-sm" textColor="secondary">
              {tChat("system.pinnedMessage", { name: people.charlie.name })}
            </Typography>
          </MessageContent>
        </MessageBase>
        <MockMessage person={people.dana} time={time} content={quoteContent} />
        <MockMessage person={people.alice} time={time} content={codeContent} />
        <MockMessage
          person={people.alice}
          time={time}
          content={t("themeCreator.mock.messages.failed")}
          grouped
          failed
        />
        <View style={styles.typing}>
          <PreviewAvatar person={people.bob} size={18} />
          <Typography level="body-xs" textColor="secondary" truncate="single">
            {tChat("typing.one", { name: people.bob.name })}
          </Typography>
        </View>
      </ScrollView>

      <Paper
        surfaceRole={hasWallpaper ? "composer" : undefined}
        variant={surfaceVariant}
        elevation={hasWallpaper ? 0 : embossed ? 3 : 0}
        style={[
          styles.composer,
          { paddingBottom: 10 + bottomInset },
          hasWallpaper ? null : { backgroundColor: theme.colors.surface },
          {
            borderTopColor: formatColor(theme.colors.neutral, {
              alpha: 20,
              format: "hexa",
            }),
          },
        ]}
      >
        <IconButton
          padding={8}
          style={styles.round}
          accessibilityElementsHidden
        >
          <PlusIcon size={20} weight="bold" />
        </IconButton>
        <Paper elevation={embossed ? 4 : 0} style={styles.composerInput}>
          <Typography textColor="muted" truncate="single" style={styles.flex}>
            {tChat("composer.placeholder.channel", { channel: channelName })}
          </Typography>
          <SmileyIcon
            size={22}
            weight="fill"
            color={formatColor(theme.typography.colors.secondary)}
          />
        </Paper>
        <IconButton
          padding={8}
          color="primary"
          style={styles.round}
          accessibilityElementsHidden
        >
          <PaperPlaneTiltIcon size={20} weight="fill" />
        </IconButton>
      </Paper>
    </Paper>
  );
};

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    borderWidth: 0,
    borderRadius: 0,
    overflow: "hidden",
  },
  messages: {
    flex: 1,
  },
  messagesContent: {
    flexGrow: 1,
    justifyContent: "flex-end",
    paddingTop: 8,
    paddingBottom: 8,
  },
  authorRow: {
    flexShrink: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  details: {
    opacity: 0.6,
  },
  reactions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 4,
  },
  reactionPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 28,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  embed: {
    marginTop: 4,
    marginBottom: 2,
    padding: 8,
    borderRadius: 6,
    gap: 4,
  },
  typing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingTop: 6,
  },
  composer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderRadius: 0,
  },
  composerInput: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    marginHorizontal: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  round: {
    borderRadius: 999,
  },
  flex: {
    flex: 1,
  },
});
