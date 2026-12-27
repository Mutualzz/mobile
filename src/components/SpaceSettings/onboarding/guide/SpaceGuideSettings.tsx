import { Button } from "@components/Button";
import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { IconButton } from "@components/IconButton";
import { GuideWelcomeCard } from "@components/SpaceGuide/GuideWelcomeCard";
import { spaceGuideQueryKey } from "@components/SpaceGuide/spaceGuide.utils";
import { useSpaceGuide } from "@components/SpaceGuide/useSpaceGuide";
import {
  SettingsSection,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import { SettingsDraft } from "@contexts/SettingsDrafts.context";
import { useSheet } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  type APISpace,
  type APISpaceGuide,
  type HttpException,
  SPACE_GUIDE_MAX_RESOURCES,
  SPACE_GUIDE_MAX_TODOS,
} from "@mutualzz/types";
import { createColor, formatColor } from "@mutualzz/ui-core";
import {
  Box,
  CircularProgress,
  Divider,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import {
  ArrowLeftIcon,
  CheckIcon,
  HashIcon,
  PencilSimpleIcon,
  XIcon,
} from "phosphor-react-native";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { DashedAddButton } from "../../DashedAddButton";
import {
  appendImageDraft,
  EMPTY_IMAGE_DRAFT,
  imageDraftPreview,
  isImageDraftDirty,
  SpaceImageField,
  type SpaceImageDraft,
} from "../../profile/SpaceImageField";
import {
  GuideResourcePage,
  guideResourceChannels,
  GuideTodoPage,
  GuideWelcomePage,
} from "./GuideItemPages";
import { GuidePreviewPage } from "./GuidePreviewPage";
import {
  emptyResource,
  emptyTodo,
  type GuideDraft,
  type GuideResourceDraft,
  type GuideTodoDraft,
  sameGuideDraft,
  toGuideBody,
  toGuideDraft,
} from "./guideDraft";

const ITEM_ICON_SIZE = 40;
const BANNER_ASPECT = 3;

interface Props {
  space: Space;
  onboardingEnabled: boolean;
  onBack: () => void;
}

const extensionForMime = (mime: string) => {
  if (mime.includes("png")) return "png";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("webp")) return "webp";
  return "jpg";
};

const SectionHeader = ({
  title,
  description,
}: {
  title: string;
  description: string;
}) => (
  <Box gap={1}>
    <Typography level="title-md" weight={700} accessibilityRole="header">
      {title}
    </Typography>
    <Typography level="body-sm" textColor="muted">
      {description}
    </Typography>
  </Box>
);

const EditButton = ({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) => {
  const { theme } = useTheme();
  return (
    <IconButton
      size="sm"
      variant="solid"
      color="primary"
      accessibilityLabel={label}
      onPress={onPress}
    >
      <PencilSimpleIcon
        size={16}
        weight="fill"
        color={formatColor(theme.typography.colors.primary, {
          negate: createColor(theme.colors.primary).isLight(),
        })}
      />
    </IconButton>
  );
};

const ItemIcon = ({ children }: { children: ReactNode }) => {
  const { theme } = useTheme();
  return (
    <Box
      alignItems="center"
      justifyContent="center"
      style={{
        width: ITEM_ICON_SIZE,
        height: ITEM_ICON_SIZE,
        flexShrink: 0,
        borderRadius: 999,
        backgroundColor: formatColor(theme.colors.neutral, {
          alpha: 12,
          format: "hexa",
        }),
      }}
    >
      {children}
    </Box>
  );
};

const ItemCard = ({
  leading,
  title,
  subtitle,
  trailing,
  outlined = false,
}: {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  outlined?: boolean;
}) => {
  const { theme } = useTheme();
  return (
    <Box
      flexDirection="row"
      alignItems="center"
      gap={2}
      px={2}
      py={2}
      style={{
        borderRadius: 10,
        borderWidth: 1,
        borderColor: outlined
          ? formatColor(theme.colors.neutral, { alpha: 20, format: "hexa" })
          : "transparent",
        backgroundColor: outlined
          ? "transparent"
          : formatColor(theme.colors.neutral, { alpha: 6, format: "hexa" }),
      }}
    >
      {leading}
      <Box gap={0.25} style={{ flex: 1, minWidth: 0 }}>
        {typeof title === "string" ? (
          <Typography level="body-md" weight={600} numberOfLines={2}>
            {title}
          </Typography>
        ) : (
          title
        )}
        {subtitle}
      </Box>
      {trailing}
    </Box>
  );
};

export const SpaceGuideSettings = observer(
  ({ space, onboardingEnabled, onBack }: Props) => {
    const { t } = useTranslation(["space", "common"]);
    const app = useAppStore();
    const { theme } = useTheme();
    const { show } = useSheet();
    const queryClient = useQueryClient();
    const { data, isLoading } = useSpaceGuide(space.id);
    const [draft, setDraft] = useState<GuideDraft | null>(null);
    const [bannerDraft, setBannerDraft] =
      useState<SpaceImageDraft>(EMPTY_IMAGE_DRAFT);
    const [dismissedRecommendations, setDismissedRecommendations] =
      useState(false);

    useEffect(() => {
      if (data && !draft) setDraft(toGuideDraft(data));
    }, [data, draft]);

    const baseline = data ? toGuideDraft(data) : null;
    const guideDirty =
      !!draft && !!baseline && !sameGuideDraft(draft, baseline);
    const bannerDirty = isImageDraftDirty(bannerDraft);

    const { mutate: save, isPending: saving } = useMutation({
      mutationFn: async (current: GuideDraft) => {
        let savedGuide: APISpaceGuide | null = null;
        if (guideDirty) {
          const body = toGuideBody(current);
          const files = current.resources.flatMap((resource, index) =>
            resource.file ? [{ file: resource.file, index }] : [],
          );
          if (files.length > 0) {
            const formData = new FormData();
            formData.append("payload", JSON.stringify(body));
            for (const { file, index } of files)
              formData.append(`resourceImage${index}`, {
                uri: file.uri,
                type: file.mime,
                name: `resourceImage${index}.${extensionForMime(file.mime)}`,
              } as unknown as Blob);
            savedGuide = await app.rest.putFormData<APISpaceGuide>(
              `/spaces/${space.id}/guide`,
              formData,
            );
          } else
            savedGuide = await app.rest.put<APISpaceGuide, typeof body>(
              `/spaces/${space.id}/guide`,
              body,
            );
        }
        let savedSpace: APISpace | null = null;
        if (bannerDirty) {
          const formData = new FormData();
          appendImageDraft(formData, "guideBanner", bannerDraft);
          savedSpace = await app.rest.patchFormData<APISpace>(
            `/spaces/${space.id}`,
            formData,
          );
        }
        return { savedGuide, savedSpace };
      },
      onSuccess: ({ savedGuide, savedSpace }) => {
        if (savedGuide) {
          queryClient.setQueryData(spaceGuideQueryKey(space.id), savedGuide);
          setDraft(toGuideDraft(savedGuide));
        }
        if (savedSpace) {
          space.update(savedSpace);
          setBannerDraft(EMPTY_IMAGE_DRAFT);
        }
        app.toasts.success(t("profile.updatedSuccess"));
      },
      onError: (error: HttpException) =>
        app.toasts.error(
          error.errors?.[0]?.message ??
            error.message ??
            t("profile.genericError"),
        ),
    });

    const welcomeReady =
      !!draft?.welcomeAuthorId && !!draft.welcomeMessage.trim();

    const draftSettings = (
      <SettingsDraft
        dirty={guideDirty || bannerDirty}
        saving={saving}
        onSave={() => {
          if (!draft) return;
          if (draft.enabled && !welcomeReady) {
            app.toasts.error(t("guide.settings.welcomeRequired"));
            return;
          }
          save(draft);
        }}
        onReset={() => {
          if (baseline) setDraft(baseline);
          setBannerDraft(EMPTY_IMAGE_DRAFT);
        }}
      />
    );

    if (isLoading || !draft)
      return (
        <Box alignItems="center" justifyContent="center" p={6}>
          <CircularProgress />
        </Box>
      );

    const updateDraft = (
      changes: (current: GuideDraft) => Partial<GuideDraft>,
    ) =>
      setDraft((current) =>
        current ? { ...current, ...changes(current) } : current,
      );

    const channelOf = (channelId: string | null) =>
      space.channels.find((channel) => channel.id === channelId);

    const inChannel = (channelId: string | null) => {
      const channel = channelOf(channelId);
      if (!channel)
        return (
          <Typography level="body-xs" textColor="muted">
            {t("guide.settings.channelMissing")}
          </Typography>
        );
      return (
        <Box flexDirection="row" alignItems="center" style={{ minWidth: 0 }}>
          <Typography level="body-xs" textColor="muted">
            {`${t("guide.settings.inChannel")} `}
          </Typography>
          <Box style={{ flexShrink: 1, minWidth: 0 }}>
            <ChannelName
              hash
              name={channel.name}
              spaceId={space.id}
              level="body-xs"
              textColor="muted"
            />
          </Box>
        </Box>
      );
    };

    const channelIcon = (channelId: string | null) => {
      const channel = channelOf(channelId);
      return channel ? (
        <ChannelInlineIcon
          channel={channel}
          size={18}
          color={theme.typography.colors.secondary}
        />
      ) : (
        <HashIcon size={18} color={theme.typography.colors.secondary} />
      );
    };

    const openWelcome = () =>
      show(
        <GuideWelcomePage
          space={space}
          initialAuthorId={draft.welcomeAuthorId}
          initialMessage={draft.welcomeMessage}
          onSave={(welcomeAuthorId, welcomeMessage) =>
            updateDraft(() => ({ welcomeAuthorId, welcomeMessage }))
          }
        />,
        {
          key: "space-guide-welcome",
          title: t("guide.settings.editWelcome"),
          size: "large",
        },
      );

    const openTodo = (todo: GuideTodoDraft, isNew: boolean) =>
      show(
        <GuideTodoPage
          space={space}
          initial={todo}
          isNew={isNew}
          onSave={(saved) =>
            updateDraft((current) => ({
              todos: isNew
                ? [...current.todos, saved]
                : current.todos.map((item) =>
                    item.key === saved.key ? saved : item,
                  ),
            }))
          }
          onDelete={() =>
            updateDraft((current) => ({
              todos: current.todos.filter((item) => item.key !== todo.key),
            }))
          }
        />,
        {
          key: `space-guide-todo-${todo.key}`,
          title: isNew
            ? t("guide.settings.addTodo")
            : t("guide.settings.editTodo"),
          size: "large",
        },
      );

    const openResource = (resource: GuideResourceDraft, isNew: boolean) =>
      show(
        <GuideResourcePage
          space={space}
          initial={resource}
          isNew={isNew}
          onSave={(saved) =>
            updateDraft((current) => ({
              resources: isNew
                ? [...current.resources, saved]
                : current.resources.map((item) =>
                    item.key === saved.key ? saved : item,
                  ),
            }))
          }
          onDelete={() =>
            updateDraft((current) => ({
              resources: current.resources.filter(
                (item) => item.key !== resource.key,
              ),
            }))
          }
        />,
        {
          key: `space-guide-resource-${resource.key}`,
          title: isNew
            ? t("guide.settings.addResource")
            : t("guide.settings.editResource"),
          size: "large",
        },
      );

    const openPreview = () =>
      show(
        <GuidePreviewPage
          space={space}
          draft={draft}
          bannerUrl={
            imageDraftPreview(space.guideBannerUrl, bannerDraft) ??
            space.bannerUrl
          }
        />,
        {
          key: "space-guide-preview",
          title: t("guide.settings.preview"),
          size: "large",
        },
      );

    const usedResourceChannels = new Set(
      draft.resources.map((resource) => resource.channelId),
    );
    const recommendedChannels = dismissedRecommendations
      ? []
      : guideResourceChannels(space).filter(
          (channel) => !usedResourceChannels.has(channel.id),
        );
    const canAddResource = draft.resources.length < SPACE_GUIDE_MAX_RESOURCES;
    const canEnable = onboardingEnabled && welcomeReady;
    const divider = <Divider lineColor="muted" style={{ opacity: 0.25 }} />;

    return (
      <Box gap={4}>
        {draftSettings}
        <Box flexDirection="row" justifyContent="space-between" gap={2}>
          <Button
            size="sm"
            variant="outlined"
            color="neutral"
            startDecorator={
              <ArrowLeftIcon
                size={14}
                weight="bold"
                color={theme.typography.colors.primary}
              />
            }
            onPress={onBack}
          >
            {t("common:back")}
          </Button>
          <Button
            size="sm"
            variant="plain"
            color="primary"
            onPress={openPreview}
          >
            {t("guide.settings.preview")}
          </Button>
        </Box>

        <SettingsSection>
          <SettingsToggleRow
            title={t("guide.settings.enable")}
            description={
              !onboardingEnabled
                ? t("guide.settings.needsOnboarding")
                : !welcomeReady
                  ? t("guide.settings.welcomeRequired")
                  : t("guide.settings.enableDescription")
            }
            checked={draft.enabled}
            disabled={saving || (!draft.enabled && !canEnable)}
            onChange={(enabled) => updateDraft(() => ({ enabled }))}
          />
        </SettingsSection>

        <Box gap={2}>
          <SectionHeader
            title={t("guide.settings.welcomeTitle")}
            description={t("guide.settings.welcomeSignDescription")}
          />
          {draft.welcomeMessage.trim() ? (
            <GuideWelcomeCard
              space={space}
              authorId={draft.welcomeAuthorId}
              message={draft.welcomeMessage}
              trailing={
                <EditButton
                  label={t("guide.settings.editWelcome")}
                  onPress={openWelcome}
                />
              }
            />
          ) : (
            <DashedAddButton
              label={t("guide.settings.addWelcome")}
              onPress={openWelcome}
            />
          )}
        </Box>

        {divider}

        <Box gap={2}>
          <SectionHeader
            title={t("guide.settings.todosTitle")}
            description={t("guide.settings.todosDescription", {
              number: SPACE_GUIDE_MAX_TODOS,
            })}
          />
          <Box gap={1}>
            <Typography level="body-sm" weight={600}>
              {t("guide.settings.badExample")}
            </Typography>
            <ItemCard
              outlined
              leading={
                <ItemIcon>
                  <XIcon size={18} weight="bold" color={theme.colors.danger} />
                </ItemIcon>
              }
              title={t("guide.settings.badExampleTitle")}
              subtitle={
                <Typography level="body-xs" textColor="muted">
                  {t("guide.settings.badExampleChannel")}
                </Typography>
              }
            />
          </Box>
          <Box gap={1.5}>
            {draft.todos.map((todo) => (
              <ItemCard
                key={todo.key}
                leading={
                  <ItemIcon>
                    {todo.emojiId || todo.emojiUnicode ? (
                      <ForumTagEmoji
                        emojiId={todo.emojiId}
                        emojiName={todo.emojiUnicode}
                        size={20}
                      />
                    ) : (
                      channelIcon(todo.channelId)
                    )}
                  </ItemIcon>
                }
                title={todo.title}
                subtitle={inChannel(todo.channelId)}
                trailing={
                  <EditButton
                    label={t("guide.settings.editTodo")}
                    onPress={() => openTodo(todo, false)}
                  />
                }
              />
            ))}
            {draft.todos.length < SPACE_GUIDE_MAX_TODOS && (
              <DashedAddButton
                label={t("guide.settings.addTodo")}
                disabled={saving}
                onPress={() => openTodo(emptyTodo(), true)}
              />
            )}
          </Box>
        </Box>

        {divider}

        <Box gap={2}>
          <SectionHeader
            title={t("guide.settings.resourcesTitle")}
            description={t("guide.settings.resourcesDescription", {
              number: SPACE_GUIDE_MAX_RESOURCES,
            })}
          />
          {canAddResource && recommendedChannels.length > 0 && (
            <Box gap={1.5}>
              <Box flexDirection="row" alignItems="flex-end" gap={2}>
                <Box gap={0.25} style={{ flex: 1, minWidth: 0 }}>
                  <Typography level="body-sm" weight={600}>
                    {t("guide.settings.recommended")}
                  </Typography>
                  <Typography level="body-xs" textColor="muted">
                    {t("guide.settings.recommendedDescription")}
                  </Typography>
                </Box>
                <Button
                  size="sm"
                  variant="plain"
                  color="primary"
                  startDecorator={
                    <CheckIcon
                      size={14}
                      weight="bold"
                      color={theme.colors.primary}
                    />
                  }
                  onPress={() => setDismissedRecommendations(true)}
                >
                  {t("guide.settings.dismissAll")}
                </Button>
              </Box>
              {recommendedChannels.map((channel) => (
                <ItemCard
                  key={channel.id}
                  leading={
                    <ChannelInlineIcon
                      channel={channel}
                      size={18}
                      color={theme.typography.colors.secondary}
                    />
                  }
                  title={
                    <ChannelName
                      name={channel.name}
                      spaceId={space.id}
                      level="body-md"
                      textStyle={{ fontWeight: "600" }}
                    />
                  }
                  trailing={
                    <Button
                      size="sm"
                      color="primary"
                      onPress={() =>
                        openResource(
                          {
                            ...emptyResource(),
                            channelId: channel.id,
                            title: channel.name ?? "",
                          },
                          true,
                        )
                      }
                    >
                      {t("guide.settings.add")}
                    </Button>
                  }
                />
              ))}
            </Box>
          )}
          <Box gap={1.5}>
            {draft.resources.map((resource) => (
              <ItemCard
                key={resource.key}
                leading={<ItemIcon>{channelIcon(resource.channelId)}</ItemIcon>}
                title={resource.title}
                subtitle={inChannel(resource.channelId)}
                trailing={
                  <EditButton
                    label={t("guide.settings.editResource")}
                    onPress={() => openResource(resource, false)}
                  />
                }
              />
            ))}
            {canAddResource && (
              <DashedAddButton
                label={t("guide.settings.addResource")}
                disabled={saving}
                onPress={() => openResource(emptyResource(), true)}
              />
            )}
          </Box>
        </Box>

        {divider}

        <Box gap={2}>
          <SectionHeader
            title={t("guide.settings.banner")}
            description={t("guide.settings.bannerHint")}
          />
          <SpaceImageField
            currentUrl={space.guideBannerUrl}
            draft={bannerDraft}
            onChange={setBannerDraft}
            disabled={saving}
            aspectRatio={BANNER_ASPECT}
            fallbackColor={space.bannerColor}
          />
        </Box>
      </Box>
    );
  },
);
