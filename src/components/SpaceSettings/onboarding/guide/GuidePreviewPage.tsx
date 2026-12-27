import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { Paper } from "@components/Paper";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { GuideWelcomeCard } from "@components/SpaceGuide/GuideWelcomeCard";
import { SettingsTabs } from "@components/UserSettings/SettingsField";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { CheckCircleIcon, CircleIcon, ScrollIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { GuideDraft } from "./guideDraft";

const PREVIEW_BANNER_HEIGHT = 96;
const PREVIEW_ICON_SIZE = 52;

type PreviewView = "joiner" | "member";

interface Props {
  space: Space;
  draft: GuideDraft;
  bannerUrl: string | null;
}

const PreviewPlaceholder = ({ label }: { label: string }) => {
  const { theme } = useTheme();
  return (
    <Box
      p={2}
      alignItems="center"
      justifyContent="center"
      style={{
        borderRadius: 8,
        borderWidth: 1,
        borderStyle: "dashed",
        borderColor: formatColor(theme.colors.neutral, {
          alpha: 25,
          format: "hexa",
        }),
      }}
    >
      <Typography
        level="body-xs"
        textColor="muted"
        style={{ textAlign: "center" }}
      >
        {label}
      </Typography>
    </Box>
  );
};

export const GuidePreviewPage = observer(
  ({ space, draft, bannerUrl }: Props) => {
    const { t } = useTranslation("space");
    const { theme } = useTheme();
    const [view, setView] = useState<PreviewView>("joiner");
    const rowBackground = formatColor(theme.colors.neutral, {
      alpha: 8,
      format: "hexa",
    });

    return (
      <SheetPage>
        <Box gap={2} pb={2}>
          <SettingsTabs
            tabs={[
              { id: "joiner", label: t("guide.settings.previewJoiner") },
              { id: "member", label: t("guide.settings.previewMember") },
            ]}
            value={view}
            onChange={(id) => setView(id as PreviewView)}
          />
          <Paper
            variant="outlined"
            style={{ borderRadius: 16, overflow: "hidden" }}
          >
            <Box
              style={{
                height: PREVIEW_BANNER_HEIGHT,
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
            <Box gap={2.5} px={2.5} pb={2.5}>
              <Box gap={1}>
                <Box
                  p={0.5}
                  style={{
                    alignSelf: "flex-start",
                    marginTop: -PREVIEW_ICON_SIZE / 2,
                    borderRadius: 12,
                    backgroundColor: theme.colors.surface,
                  }}
                >
                  <SpaceIcon space={space} size={PREVIEW_ICON_SIZE} />
                </Box>
                <Typography level="body-md" weight="bold">
                  {space.name}
                </Typography>
              </Box>
              {draft.welcomeMessage.trim() ? (
                <GuideWelcomeCard
                  space={space}
                  authorId={draft.welcomeAuthorId}
                  message={draft.welcomeMessage}
                  compact
                />
              ) : (
                <PreviewPlaceholder
                  label={t("guide.settings.previewWelcomeEmpty")}
                />
              )}
              <Box gap={1}>
                <Typography level="body-sm" weight="bold">
                  {t("guide.getStarted")}
                </Typography>
                {space.rulesScreeningEnabled && (
                  <Box
                    flexDirection="row"
                    alignItems="center"
                    gap={1.5}
                    p={1.5}
                    style={{
                      borderRadius: 8,
                      backgroundColor: rowBackground,
                    }}
                  >
                    <ScrollIcon size={16} color={theme.colors.primary} />
                    <Box style={{ flex: 1, minWidth: 0 }}>
                      <Typography
                        level="body-xs"
                        weight={600}
                        numberOfLines={1}
                      >
                        {t("guide.rulesTodo")}
                      </Typography>
                    </Box>
                    {view === "member" ? (
                      <CheckCircleIcon
                        size={16}
                        weight="fill"
                        color={theme.colors.success}
                      />
                    ) : (
                      <CircleIcon
                        size={16}
                        color={theme.typography.colors.muted}
                      />
                    )}
                  </Box>
                )}
                {draft.todos.length === 0 && (
                  <PreviewPlaceholder
                    label={t("guide.settings.previewTodosEmpty")}
                  />
                )}
                {draft.todos.map((todo) => {
                  const channel = space.channels.find(
                    (item) => item.id === todo.channelId,
                  );
                  return (
                    <Box
                      key={todo.key}
                      flexDirection="row"
                      alignItems="center"
                      gap={1.5}
                      p={1.5}
                      style={{
                        borderRadius: 8,
                        backgroundColor: rowBackground,
                      }}
                    >
                      {(todo.emojiId || todo.emojiUnicode) && (
                        <ForumTagEmoji
                          emojiId={todo.emojiId}
                          emojiName={todo.emojiUnicode}
                          size={16}
                        />
                      )}
                      <Box style={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          level="body-xs"
                          weight={600}
                          numberOfLines={1}
                        >
                          {todo.title}
                        </Typography>
                        {channel && (
                          <Box flexDirection="row" alignItems="center">
                            <Typography level="body-xs" textColor="muted">
                              {`${t("guide.settings.inChannel")} `}
                            </Typography>
                            <ChannelName
                              hash
                              name={channel.name}
                              spaceId={space.id}
                              level="body-xs"
                              textColor="muted"
                            />
                          </Box>
                        )}
                      </Box>
                      {view === "member" ? (
                        <CheckCircleIcon
                          size={16}
                          weight="fill"
                          color={theme.colors.success}
                        />
                      ) : (
                        <CircleIcon
                          size={16}
                          color={theme.typography.colors.muted}
                        />
                      )}
                    </Box>
                  );
                })}
              </Box>
              <Box gap={1}>
                <Typography level="body-sm" weight="bold">
                  {t("guide.resourcesTitle")}
                </Typography>
                {draft.resources.length === 0 && (
                  <PreviewPlaceholder
                    label={t("guide.settings.previewResourcesEmpty")}
                  />
                )}
                {draft.resources.map((resource) => {
                  const channel = space.channels.find(
                    (item) => item.id === resource.channelId,
                  );
                  return (
                    <Box
                      key={resource.key}
                      flexDirection="row"
                      alignItems="center"
                      gap={1.5}
                      p={1.5}
                      style={{
                        borderRadius: 8,
                        backgroundColor: rowBackground,
                      }}
                    >
                      {channel && (
                        <ChannelInlineIcon
                          channel={channel}
                          size={14}
                          color={theme.typography.colors.secondary}
                        />
                      )}
                      <Box style={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          level="body-xs"
                          weight={600}
                          numberOfLines={1}
                        >
                          {resource.title}
                        </Typography>
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            </Box>
          </Paper>
        </Box>
      </SheetPage>
    );
  },
);
