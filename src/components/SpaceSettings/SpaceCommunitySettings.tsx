import { Button } from "@components/Button";
import { ChannelName } from "@components/Channel/ChannelName";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { Paper } from "@components/Paper";
import { spaceSettingsHref } from "@components/Space/sheet/SpaceSettingsNavContent";
import {
  SettingsCard,
  SettingsSelectRow,
} from "@components/UserSettings/SettingsField";
import { SettingsDraft } from "@contexts/SettingsDrafts.context";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import { useAppStore } from "@hooks/useStores";
import type { APISpace, HttpException } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import type { Selection } from "@utils/markdown/types";
import { useScaledDescriptionMinHeight } from "@utils/accessibilityLayout";
import { observer } from "mobx-react-lite";
import { CompassIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SpaceLanguageField } from "./profile/SpaceLanguageField";
import { SpaceRulesScreeningSettings } from "./SpaceRulesScreeningSettings";

const NO_RULES_CHANNEL = "none";

interface Props {
  space: Space;
}

export const SpaceCommunitySettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const { theme } = useTheme();
  const { navigate } = useAppNavigation();
  const openOptions = useSettingsOptionSheet();
  const descriptionMinHeight = useScaledDescriptionMinHeight(100);
  const [rulesChannelId, setRulesChannelId] = useState(space.rulesChannelId);
  const [locale, setLocale] = useState(space.locale);
  const [description, setDescription] = useState(space.description ?? "");
  const [descriptionSelection, setDescriptionSelection] = useState<Selection>({
    start: 0,
    end: 0,
  });

  const textChannels = space.channels.filter(
    (channel) => channel.isTextChannel,
  );
  const rulesChannel = rulesChannelId
    ? textChannels.find((channel) => channel.id === rulesChannelId)
    : undefined;
  const isOwner = !!app.account && space.ownerId === app.account.id;

  const hasChanges =
    rulesChannelId !== space.rulesChannelId ||
    locale !== space.locale ||
    description !== (space.description ?? "");

  const resetFields = (source: Space | APISpace) => {
    setRulesChannelId(source.rulesChannelId ?? null);
    setLocale(source.locale ?? null);
    setDescription(source.description ?? "");
  };

  const { mutate: save, isPending: saving } = useMutation({
    mutationFn: () => {
      const formData = new FormData();
      if (rulesChannelId !== space.rulesChannelId)
        formData.append("rulesChannelId", rulesChannelId ?? "");
      if (locale !== space.locale) formData.append("locale", locale ?? "");
      if (description !== (space.description ?? ""))
        formData.append("description", description);
      return app.rest.patchFormData<APISpace>(`/spaces/${space.id}`, formData);
    },
    onSuccess: (updated) => {
      space.update(updated);
      resetFields(updated);
      app.toasts.success(t("profile.updatedSuccess"));
    },
    onError: (error: HttpException) =>
      app.toasts.error(
        error.errors?.[0]?.message ??
          error.message ??
          t("profile.genericError"),
      ),
  });

  const openRulesChannelPicker = () =>
    openOptions({
      key: `rules-channel-${space.id}`,
      title: t("community.rulesChannel"),
      caption: t("community.rulesChannelDescription"),
      options: [
        { value: NO_RULES_CHANNEL, label: t("community.noRulesChannel") },
        ...textChannels.map((channel) => ({
          value: channel.id,
          label: `#${markdownToPlainText(channel.name)}`,
          labelNode: (
            <ChannelName
              hash
              name={channel.name}
              spaceId={channel.spaceId}
              level="body-md"
            />
          ),
        })),
      ],
      selected: rulesChannelId ?? NO_RULES_CHANNEL,
      onSelect: (value) =>
        setRulesChannelId(value === NO_RULES_CHANNEL ? null : value),
    });

  return (
    <Box gap={4}>
      {isOwner && (
        <SettingsCard
          title={t("community.growTitle")}
          description={t("community.growDescription")}
        >
          <Box style={{ flexDirection: "row" }}>
            <Button
              size="sm"
              color="neutral"
              variant="soft"
              startDecorator={
                <CompassIcon
                  size={16}
                  weight="fill"
                  color={theme.typography.colors.primary}
                />
              }
              onPress={() => navigate(spaceSettingsHref(space.id, "explore"))}
            >
              {t("community.applyDiscovery")}
            </Button>
          </Box>
        </SettingsCard>
      )}

      <SettingsCard>
        <SettingsSelectRow
          title={t("community.rulesChannel")}
          description={t("community.rulesChannelDescription")}
          value={
            rulesChannel
              ? `#${markdownToPlainText(rulesChannel.name)}`
              : t("community.noRulesChannel")
          }
          valueNode={
            rulesChannel ? (
              <ChannelName
                hash
                name={rulesChannel.name}
                spaceId={rulesChannel.spaceId}
                level="body-sm"
              />
            ) : undefined
          }
          disabled={saving}
          onPress={openRulesChannelPicker}
        />
      </SettingsCard>

      <SettingsCard>
        <SpaceLanguageField
          locale={locale}
          onChange={setLocale}
          disabled={saving}
        />
      </SettingsCard>

      <Box gap={1}>
        <Typography level="body-sm" weight={600}>
          {t("profile.description")}
        </Typography>
        <Typography level="body-xs" textColor="muted">
          {t("community.descriptionHint")}
        </Typography>
        <Paper
          p={1}
          style={{ borderRadius: 12, minHeight: descriptionMinHeight }}
          elevation={app.settings?.preferEmbossed ? 2 : 0}
        >
          <MarkdownInput
            paddingLeft={14}
            paddingRight={14}
            paddingTop={12}
            paddingBottom={12}
            value={description}
            onChange={setDescription}
            selection={descriptionSelection}
            onChangeSelection={setDescriptionSelection}
            placeholder={t("profile.descriptionPlaceholder")}
            editable={!saving}
            enableMentions={false}
            enableEmoticons={false}
            enableEmojiAutocomplete={false}
            elevation={0}
          />
        </Paper>
      </Box>

      <SettingsDraft
        dirty={hasChanges}
        saving={saving}
        onSave={() => save()}
        onReset={() => resetFields(space)}
      />

      <SpaceRulesScreeningSettings space={space} />
    </Box>
  );
});
