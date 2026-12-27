import { NsfwFlagToggle } from "@components/Space/NsfwFlagToggle";
import { SettingsDraft } from "@contexts/SettingsDrafts.context";
import { Button } from "@components/Button";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import {
  SettingsCard,
  SettingsRadioRow,
  SettingsSection,
  SettingsSelectRow,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import { ChannelName } from "@components/Channel/ChannelName";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import { systemChannelFlags as systemChannelFlagBits } from "@mutualzz/bitfield";
import { useAppStore } from "@hooks/useStores";
import {
  type APISpace,
  DEFAULT_NOTIFICATION_LEVEL,
  type HttpException,
  NotificationLevel,
} from "@mutualzz/types";
import { Box, InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useScaledSquareSize } from "@utils/accessibilityLayout";
import { CameraIcon, TrashIcon } from "phosphor-react-native";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { Image, Pressable } from "react-native";
import ImagePicker from "react-native-image-crop-picker";
import { useTranslation } from "react-i18next";

interface Props {
  space: Space;
}

const NO_SYSTEM_CHANNEL = "none";

function extensionForMime(mime: string) {
  if (mime.includes("png")) return "png";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("webp")) return "webp";
  return "jpg";
}

export const SpaceOverviewSettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const { t: tSettings } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { theme } = useTheme();
  const spaceIconSize = useScaledSquareSize(80);

  const [name, setName] = useState(space.name);
  const [systemChannelId, setSystemChannelId] = useState(space.systemChannelId);
  const [systemChannelFlags, setSystemChannelFlags] = useState(
    space.systemChannelFlags,
  );
  const [defaultNotificationLevel, setDefaultNotificationLevel] = useState(
    space.defaultNotificationLevel,
  );
  const openOptions = useSettingsOptionSheet();
  const [imageFile, setImageFile] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState("image/jpeg");
  const [removeIcon, setRemoveIcon] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasChanges =
    name.trim() !== space.name ||
    imageFile !== null ||
    removeIcon ||
    systemChannelId !== space.systemChannelId ||
    systemChannelFlags !== space.systemChannelFlags ||
    defaultNotificationLevel !== space.defaultNotificationLevel;

  const textChannels = space.channels.filter(
    (channel) => channel.isTextChannel,
  );
  const systemChannel = systemChannelId
    ? textChannels.find((channel) => channel.id === systemChannelId)
    : undefined;

  const isFlagOn = (flag: keyof typeof systemChannelFlagBits) =>
    (systemChannelFlags & systemChannelFlagBits[flag]) !== 0;

  const setFlag = (flag: keyof typeof systemChannelFlagBits, on: boolean) =>
    setSystemChannelFlags((current) =>
      on
        ? current | systemChannelFlagBits[flag]
        : current & ~systemChannelFlagBits[flag],
    );

  const openSystemChannelPicker = () =>
    openOptions({
      key: `system-channel-${space.id}`,
      title: t("systemMessages.channel"),
      caption: t("systemMessages.channelDescription"),
      options: [
        { value: NO_SYSTEM_CHANNEL, label: t("systemMessages.none") },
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
      selected: systemChannelId ?? NO_SYSTEM_CHANNEL,
      onSelect: (value) =>
        setSystemChannelId(value === NO_SYSTEM_CHANNEL ? null : value),
    });

  const { mutate: saveProfile, isPending: saving } = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append("name", name.trim());

      if (removeIcon) {
        formData.append("icon", "");
      } else if (imageFile) {
        formData.append("icon", {
          uri: imageFile,
          type: imageMime,
          name: `space-icon.${extensionForMime(imageMime)}`,
        } as unknown as Blob);
      }

      if (systemChannelId !== space.systemChannelId)
        formData.append("systemChannelId", systemChannelId ?? "");

      if (systemChannelFlags !== space.systemChannelFlags)
        formData.append("systemChannelFlags", String(systemChannelFlags));

      if (defaultNotificationLevel !== space.defaultNotificationLevel)
        formData.append(
          "defaultNotificationLevel",
          String(defaultNotificationLevel),
        );

      return app.rest.patchFormData<APISpace>(`/spaces/${space.id}`, formData);
    },
    onSuccess: (updated) => {
      space.update(updated);
      setSystemChannelId(updated.systemChannelId ?? null);
      setSystemChannelFlags(updated.systemChannelFlags ?? 0);
      setDefaultNotificationLevel(
        updated.defaultNotificationLevel ?? DEFAULT_NOTIFICATION_LEVEL,
      );
      setImageFile(null);
      setImageMime("image/jpeg");
      setRemoveIcon(false);
      setError(null);
      app.toasts.success(t("profile.updatedSuccess"));
    },
    onError: (err: HttpException) => {
      const message =
        err.errors?.[0]?.message ?? err.message ?? t("profile.genericError");
      setError(message);
      app.toasts.error(message);
    },
  });

  const handlePickIcon = () => {
    ImagePicker.openPicker({
      mediaType: "photo",
      cropping: true,
      cropperCircleOverlay: true,
    })
      .then((image) => {
        setImageFile(image.path);
        setImageMime(image.mime ?? "image/jpeg");
        setRemoveIcon(false);
        setError(null);
      })
      .catch(() => {
        return;
      });
  };

  const clearImage = () => {
    setImageFile(null);
    setImageMime("image/jpeg");
  };

  return (
    <Box gap={4} p={3}>
      <Box style={{ gap: 8 }}>
        <Typography level="body-sm" weight={600}>
          {t("profile.spaceIcon")}
        </Typography>
        <Box
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 16,
          }}
        >
          {imageFile ? (
            <Box style={{ gap: 8, alignItems: "center" }}>
              <Image
                source={{ uri: imageFile }}
                style={{
                  width: spaceIconSize,
                  height: spaceIconSize,
                  borderRadius: spaceIconSize / 2,
                }}
              />
              <Button
                style={{ alignSelf: "center" }}
                size="sm"
                variant="plain"
                color="danger"
                onPress={clearImage}
              >
                {tCommon("cancel")}
              </Button>
            </Box>
          ) : (
            <Pressable onPress={handlePickIcon} disabled={saving}>
              <Box
                style={{
                  position: "relative",
                  width: spaceIconSize,
                  height: spaceIconSize,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <SpaceIcon
                  space={removeIcon ? null : space}
                  size={spaceIconSize}
                />
                <Box
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 4,
                    borderRadius: spaceIconSize / 2,
                    backgroundColor: "rgba(0,0,0,0.45)",
                  }}
                >
                  <CameraIcon
                    size={18}
                    color={theme.typography.colors.primary}
                    weight="fill"
                  />
                  <Typography
                    level="body-xs"
                    weight={700}
                    style={{ textAlign: "center" }}
                  >
                    {tSettings("account.change")}
                  </Typography>
                </Box>
              </Box>
            </Pressable>
          )}

          {!imageFile && space.icon && !removeIcon && (
            <Button
              size="sm"
              variant="soft"
              color="danger"
              startDecorator={<TrashIcon size={16} weight="fill" />}
              onPress={() => setRemoveIcon(true)}
              disabled={saving}
            >
              {t("channels.removeIcon")}
            </Button>
          )}

          {removeIcon && (
            <Button
              size="sm"
              variant="plain"
              onPress={() => setRemoveIcon(false)}
              disabled={saving}
            >
              {t("channels.restoreIcon")}
            </Button>
          )}
        </Box>
      </Box>

      <Box style={{ gap: 8 }}>
        <Typography level="body-sm" weight={600}>
          {t("profile.name")}{" "}
          <Typography variant="plain" color="danger">
            *
          </Typography>
        </Typography>
        <InputDefault
          fullWidth
          value={name}
          onChangeText={(value) => {
            setError(null);
            setName(value);
          }}
          editable={!saving}
        />
      </Box>

      <SettingsCard>
        <SettingsSelectRow
          title={t("systemMessages.channel")}
          description={t("systemMessages.channelDescription")}
          value={
            systemChannel
              ? `#${markdownToPlainText(systemChannel.name)}`
              : t("systemMessages.none")
          }
          valueNode={
            systemChannel ? (
              <ChannelName
                hash
                name={systemChannel.name}
                spaceId={systemChannel.spaceId}
                level="body-sm"
              />
            ) : undefined
          }
          disabled={saving}
          onPress={openSystemChannelPicker}
        />
        <SettingsToggleRow
          title={t("systemMessages.joinMessages")}
          checked={!isFlagOn("SuppressJoinNotifications")}
          disabled={saving || !systemChannelId}
          onChange={(checked) => setFlag("SuppressJoinNotifications", !checked)}
        />
        <SettingsToggleRow
          title={t("systemMessages.waveButton")}
          description={t("systemMessages.waveButtonDescription")}
          checked={!isFlagOn("SuppressJoinNotificationReplies")}
          disabled={
            saving || !systemChannelId || isFlagOn("SuppressJoinNotifications")
          }
          onChange={(checked) =>
            setFlag("SuppressJoinNotificationReplies", !checked)
          }
        />
      </SettingsCard>

      <SettingsSection
        title={t("defaultNotifications.title")}
        description={t("defaultNotifications.description")}
      >
        <SettingsRadioRow
          title={t("defaultNotifications.all")}
          selected={defaultNotificationLevel === NotificationLevel.All}
          disabled={saving}
          onSelect={() => setDefaultNotificationLevel(NotificationLevel.All)}
        />
        <SettingsRadioRow
          title={t("defaultNotifications.mentions")}
          selected={defaultNotificationLevel === NotificationLevel.Mentions}
          disabled={saving}
          onSelect={() =>
            setDefaultNotificationLevel(NotificationLevel.Mentions)
          }
        />
      </SettingsSection>

      <NsfwFlagToggle kind="space" space={space} />

      {error && (
        <Typography variant="plain" color="danger" level="body-sm">
          {error}
        </Typography>
      )}

      <SettingsDraft
        dirty={hasChanges}
        saving={saving}
        canSave={name.trim().length > 0}
        onSave={() => saveProfile()}
        onReset={() => {
          setName(space.name);
          setSystemChannelId(space.systemChannelId);
          setSystemChannelFlags(space.systemChannelFlags);
          setDefaultNotificationLevel(space.defaultNotificationLevel);
          clearImage();
          setRemoveIcon(false);
          setError(null);
        }}
      />
    </Box>
  );
});
