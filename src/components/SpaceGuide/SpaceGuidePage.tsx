import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSpaceRulesSheet } from "@components/SpaceRules/SpaceRulesPage";
import type { APISpaceGuide, APISpaceGuideResource } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import {
  CaretRightIcon,
  CheckCircleIcon,
  CircleIcon,
  ScrollIcon,
} from "phosphor-react-native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView } from "react-native";
import { GuideWelcomeCard } from "./GuideWelcomeCard";
import { guideRulesTodo, spaceGuideProgress } from "./spaceGuide.utils";

const BANNER_HEIGHT = 140;
const ICON_SIZE = 72;

interface Props {
  space: Space;
  guide: APISpaceGuide;
  bottomInset?: number;
}

const SectionTitle = ({
  title,
  trailing,
}: {
  title: string;
  trailing?: ReactNode;
}) => (
  <Box flexDirection="row" alignItems="center" gap={2}>
    <Box style={{ flex: 1, minWidth: 0 }}>
      <Typography level="body-md" weight="bold" accessibilityRole="header">
        {title}
      </Typography>
    </Box>
    {trailing}
  </Box>
);

const TodoRow = observer(
  ({
    space,
    channelId,
    leading,
    title,
    done,
    onOpen,
  }: {
    space: Space;
    channelId?: string;
    leading?: ReactNode;
    title: string;
    done: boolean;
    onOpen: () => void;
  }) => {
    const { theme } = useTheme();
    const channel = channelId
      ? space.channels.find((item) => item.id === channelId)
      : undefined;

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ checked: done }}
        accessibilityLabel={title}
        onPress={onOpen}
        style={({ pressed }) => ({
          borderRadius: 8,
          backgroundColor: formatColor(theme.colors.neutral, {
            alpha: pressed ? 12 : 6,
            format: "hexa",
          }),
        })}
      >
        <Box flexDirection="row" alignItems="center" gap={2} px={2.5} py={2}>
          {done ? (
            <CheckCircleIcon
              size={24}
              weight="fill"
              color={theme.colors.success}
            />
          ) : (
            <CircleIcon size={24} color={theme.typography.colors.muted} />
          )}
          {leading}
          <Box gap={0.25} style={{ flex: 1, minWidth: 0 }}>
            <Typography
              level="body-md"
              weight={600}
              textColor={done ? "muted" : undefined}
              style={done ? { textDecorationLine: "line-through" } : undefined}
            >
              {title}
            </Typography>
            {channel && (
              <Box flexDirection="row" alignItems="center" gap={1}>
                <ChannelInlineIcon
                  channel={channel}
                  size={14}
                  color={theme.typography.colors.muted}
                />
                <Box style={{ flex: 1, minWidth: 0 }}>
                  <ChannelName
                    name={channel.name}
                    spaceId={space.id}
                    level="body-xs"
                    textColor="muted"
                  />
                </Box>
              </Box>
            )}
          </Box>
          <CaretRightIcon
            size={16}
            weight="bold"
            color={theme.typography.colors.primary}
          />
        </Box>
      </Pressable>
    );
  },
);

const ResourceCard = observer(
  ({
    space,
    resource,
    onOpen,
  }: {
    space: Space;
    resource: APISpaceGuideResource;
    onOpen: () => void;
  }) => {
    const { theme } = useTheme();
    const channel = space.channels.find(
      (item) => item.id === resource.channelId,
    );

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={resource.title}
        onPress={onOpen}
        style={({ pressed }) => ({
          overflow: "hidden",
          borderRadius: 10,
          borderWidth: 1,
          borderColor: formatColor(theme.colors.neutral, {
            alpha: 10,
            format: "hexa",
          }),
          backgroundColor: formatColor(theme.colors.neutral, {
            alpha: pressed ? 12 : 6,
            format: "hexa",
          }),
        })}
      >
        <Box
          style={{
            width: "100%",
            aspectRatio: 16 / 9,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor:
              space.bannerColor ??
              formatColor(theme.colors.primary, { alpha: 25, format: "hexa" }),
          }}
        >
          {resource.image ? (
            <Image
              source={{ uri: space.guideResourceUrl(resource.image) }}
              contentFit="cover"
              style={{ width: "100%", height: "100%" }}
              accessibilityIgnoresInvertColors
            />
          ) : (
            channel && (
              <Box style={{ opacity: 0.6 }}>
                <ChannelInlineIcon
                  channel={channel}
                  size={40}
                  color={theme.typography.colors.primary}
                />
              </Box>
            )
          )}
        </Box>
        <Box gap={0.5} p={2.5}>
          <Typography level="body-md" weight={600}>
            {resource.title}
          </Typography>
          {resource.description ? (
            <Typography level="body-sm" textColor="muted" numberOfLines={2}>
              {resource.description}
            </Typography>
          ) : null}
        </Box>
      </Pressable>
    );
  },
);

export const SpaceGuidePage = observer(
  ({ space, guide, bottomInset = 0 }: Props) => {
    const { t } = useTranslation("space");
    const { theme } = useTheme();
    const { navigate } = useAppNavigation();
    const openRules = useSpaceRulesSheet();
    const completed = new Set(guide.completedTodoIds);
    const rulesTodo = guideRulesTodo(space);
    const progress = spaceGuideProgress(guide, rulesTodo);
    const bannerUrl = space.guideBannerUrl ?? space.bannerUrl;

    const openChannel = (channelId: string) =>
      navigate(`/spaces/channel/${channelId}`);

    return (
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: bottomInset }}
      >
        <Box p={2} pb={4} gap={4}>
          <Box>
            <Box
              style={{
                height: BANNER_HEIGHT,
                borderRadius: 12,
                overflow: "hidden",
                backgroundColor:
                  space.bannerColor ??
                  formatColor(theme.colors.primary, {
                    alpha: 35,
                    format: "hexa",
                  }),
              }}
            >
              {bannerUrl ? (
                <Image
                  source={{ uri: bannerUrl }}
                  contentFit="cover"
                  style={{ width: "100%", height: "100%" }}
                  accessibilityIgnoresInvertColors
                />
              ) : null}
            </Box>
            <Box
              flexDirection="row"
              alignItems="flex-end"
              gap={2}
              px={2}
              style={{ marginTop: -ICON_SIZE / 2 }}
            >
              <Box
                p={0.75}
                style={{
                  borderRadius: 20,
                  backgroundColor: theme.colors.surface,
                }}
              >
                <SpaceIcon space={space} size={ICON_SIZE} />
              </Box>
              <Box pb={1} style={{ flex: 1, minWidth: 0 }}>
                <Typography level="h5" weight="bold" numberOfLines={1}>
                  {space.name}
                </Typography>
              </Box>
            </Box>
          </Box>

          <GuideWelcomeCard
            space={space}
            authorId={guide.welcomeAuthorId}
            message={guide.welcomeMessage}
          />

          {progress.total > 0 && (
            <Box gap={2}>
              <SectionTitle
                title={t("guide.todosTitle")}
                trailing={
                  <Typography level="body-sm" textColor="muted">
                    {t("guide.progress", {
                      done: progress.done,
                      total: progress.total,
                    })}
                  </Typography>
                }
              />
              <Box gap={1}>
                {rulesTodo && (
                  <TodoRow
                    space={space}
                    leading={
                      <ScrollIcon size={24} color={theme.colors.primary} />
                    }
                    title={t("guide.rulesTodo")}
                    done={rulesTodo.done}
                    onOpen={() => openRules(space)}
                  />
                )}
                {guide.todos.map((todo) => (
                  <TodoRow
                    key={todo.id}
                    space={space}
                    channelId={todo.channelId}
                    leading={
                      (todo.emojiId || todo.emojiUnicode) && (
                        <ForumTagEmoji
                          emojiId={todo.emojiId}
                          emojiName={todo.emojiUnicode}
                          size={24}
                        />
                      )
                    }
                    title={todo.title}
                    done={completed.has(todo.id)}
                    onOpen={() => openChannel(todo.channelId)}
                  />
                ))}
              </Box>
            </Box>
          )}

          {guide.resources.length > 0 && (
            <Box gap={2}>
              <SectionTitle title={t("guide.resourcesTitle")} />
              <Box gap={2}>
                {guide.resources.map((resource) => (
                  <ResourceCard
                    key={resource.id}
                    space={space}
                    resource={resource}
                    onOpen={() => openChannel(resource.channelId)}
                  />
                ))}
              </Box>
            </Box>
          )}
        </Box>
      </ScrollView>
    );
  },
);
