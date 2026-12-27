import { channelFieldToRawMarkdown } from "@utils/markdown/channelFieldMarkdown";
import { ChannelNameField } from "@components/Channel/ChannelNameField";
import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { ChannelIconField } from "@components/Channel/ChannelIconField";
import { useChannelIconDraft } from "@components/Channel/useChannelIconDraft";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { SettingsToggleRow } from "@components/UserSettings/SettingsField";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  ChannelType,
  type APIChannel,
  type HttpException,
} from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { formatColor } from "@mutualzz/ui-core";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

const CHANNEL_TYPES = [
  ChannelType.Text,
  ChannelType.Voice,
  ChannelType.Forum,
] as const;

const TYPE_LABEL_KEYS = {
  [ChannelType.Text]: {
    label: "channels.create.text",
    description: "channels.create.textDescription",
  },
  [ChannelType.Voice]: {
    label: "channels.create.voice",
    description: "channels.create.voiceDescription",
  },
  [ChannelType.Forum]: {
    label: "channels.create.forum",
    description: "channels.create.forumDescription",
  },
} as const;

interface ChannelCreatePageProps {
  space: Space;
  parent?: Channel;
}

const ChannelCreatePage = observer(
  ({ space, parent }: ChannelCreatePageProps) => {
    const app = useAppStore();
    const page = useSheetPage();
    const { navigate } = useAppNavigation();
    const { t } = useTranslation("space");
    const { theme } = useTheme();
    const [name, setName] = useState("");
    const iconDraft = useChannelIconDraft();
    const [type, setType] = useState<ChannelType>(ChannelType.Text);
    const [error, setError] = useState<string | null>(null);
    const [isPrivate, setIsPrivate] = useState(false);
    const isInPrivateCategory = parent?.isPrivate ?? false;
    const canMakePrivate = !!space.members.me?.hasAnyPermission(
      ["ManageRoles"],
      parent,
    );

    const { mutate: createChannel, isPending } = useMutation({
      mutationKey: ["create-channel", space.id],
      mutationFn: async () => {
        const formData = new FormData();
        formData.append(
          "name",
          channelFieldToRawMarkdown(app, name, [], space.id).trim(),
        );
        formData.append("type", String(type));
        formData.append("spaceId", space.id);
        if (parent) formData.append("parentId", parent.id);
        if (isPrivate && canMakePrivate && !isInPrivateCategory)
          formData.append("private", "true");
        iconDraft.appendTo(formData);
        return app.rest.postFormData<APIChannel>("channels", formData);
      },
      onSuccess: async (newChannel) => {
        await page.close();
        if (
          newChannel.type === ChannelType.Text ||
          newChannel.type === ChannelType.Forum
        ) {
          navigate(`/spaces/channel/${newChannel.id}`);
          app.setSpacesDrawerOpen(false);
        }
      },
      onError: (createError: HttpException) => {
        setError(createError.errors?.[0]?.message ?? createError.message);
      },
    });

    const neutralBorder = formatColor(theme.colors.neutral, {
      alpha: 24,
      format: "hexa",
    });

    return (
      <SheetPage
        footer={
          <SheetFooter
            label={t("channels.create.submit")}
            disabled={!name.trim()}
            pending={isPending}
            onPress={() => createChannel()}
          />
        }
      >
        <Box gap={4}>
          <Box gap={1.5}>
            <Typography level="body-sm" weight={500}>
              {t("channels.create.type")}
            </Typography>
            <Box gap={1.5} accessibilityRole="radiogroup">
              {CHANNEL_TYPES.map((channelType) => {
                const selected = type === channelType;
                return (
                  <Pressable
                    key={channelType}
                    accessibilityRole="radio"
                    accessibilityState={{
                      checked: selected,
                      disabled: isPending,
                    }}
                    accessibilityLabel={t(TYPE_LABEL_KEYS[channelType].label)}
                    disabled={isPending}
                    onPress={() => setType(channelType)}
                  >
                    <Box
                      flexDirection="row"
                      alignItems="center"
                      gap={2.5}
                      p={2.5}
                      style={{
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: selected
                          ? theme.colors.primary
                          : neutralBorder,
                        backgroundColor: selected
                          ? formatColor(theme.colors.primary, {
                              alpha: 14,
                              format: "hexa",
                            })
                          : "transparent",
                      }}
                    >
                      <ChannelIcon type={channelType} size={20} />
                      <Box flex={1} minWidth={0} gap={0.5}>
                        <Typography level="body-md" weight={600}>
                          {t(TYPE_LABEL_KEYS[channelType].label)}
                        </Typography>
                        <Typography level="body-xs" textColor="muted">
                          {t(TYPE_LABEL_KEYS[channelType].description)}
                        </Typography>
                      </Box>
                      <View
                        style={[
                          styles.radio,
                          {
                            borderColor: selected
                              ? theme.colors.primary
                              : theme.typography.colors.muted,
                          },
                        ]}
                      >
                        {selected ? (
                          <View
                            style={[
                              styles.radioDot,
                              { backgroundColor: theme.colors.primary },
                            ]}
                          />
                        ) : null}
                      </View>
                    </Box>
                  </Pressable>
                );
              })}
            </Box>
          </Box>

          <ChannelNameField
            label={t("channels.create.name")}
            autoFocus
            placeholder={t("channels.create.namePlaceholder")}
            value={name}
            onChange={setName}
            spaceId={space.id}
            icon={<ChannelIcon type={type} />}
          />

          <ChannelIconField
            spaceId={space.id}
            type={type}
            draft={iconDraft}
            disabled={isPending}
          />

          {canMakePrivate || isInPrivateCategory ? (
            <SettingsToggleRow
              title={t("channels.permissions.private")}
              description={t(
                isInPrivateCategory
                  ? "channels.permissions.syncedHint"
                  : "channels.permissions.privateHint",
              )}
              checked={isPrivate || isInPrivateCategory}
              disabled={isPending || isInPrivateCategory}
              onChange={setIsPrivate}
            />
          ) : null}

          {error ? (
            <Typography color="danger" level="body-sm">
              {error}
            </Typography>
          ) : null}
        </Box>
      </SheetPage>
    );
  },
);

export function useChannelCreatePage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("space");

  return useCallback(
    (space: Space, parent?: Channel) =>
      push(<ChannelCreatePage space={space} parent={parent} />, {
        key: `create-channel-${space.id}`,
        title: t("channels.create.title"),
        subtitle: parent
          ? t("channels.create.inCategory", {
              name: markdownToPlainText(parent.name),
            })
          : undefined,
      }),
    [push, t],
  );
}

const RADIO_SIZE = 20;
const RADIO_DOT_SIZE = 10;

const styles = StyleSheet.create({
  radio: {
    width: RADIO_SIZE,
    height: RADIO_SIZE,
    borderRadius: RADIO_SIZE / 2,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioDot: {
    width: RADIO_DOT_SIZE,
    height: RADIO_DOT_SIZE,
    borderRadius: RADIO_DOT_SIZE / 2,
  },
});
