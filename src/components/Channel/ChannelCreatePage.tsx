import { channelFieldToRawMarkdown } from "@utils/markdown/channelFieldMarkdown";
import { ChannelNameField } from "@components/Channel/ChannelNameField";
import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  ChannelType,
  type APIChannel,
  type HttpException,
} from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { CameraIcon, XIcon } from "phosphor-react-native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleSheet, View } from "react-native";
import ImagePicker from "react-native-image-crop-picker";

const CHANNEL_TYPES = [ChannelType.Text, ChannelType.Voice] as const;
const ICON_SIZE = 72;

interface PickedIcon {
  uri: string;
  mime: string;
}

interface ChannelCreatePageProps {
  space: Space;
  parent?: Channel;
}

const ChannelCreatePage = ({ space, parent }: ChannelCreatePageProps) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { navigate } = useAppNavigation();
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<PickedIcon | null>(null);
  const [rounded, setRounded] = useState(false);
  const [type, setType] = useState<ChannelType>(ChannelType.Text);
  const [error, setError] = useState<string | null>(null);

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
      if (icon) {
        formData.append("icon", {
          uri: icon.uri,
          type: icon.mime,
          name: "channel-icon.png",
        } as unknown as Blob);
        if (rounded) formData.append("rounded", "true");
      }
      return app.rest.postFormData<APIChannel>("channels", formData);
    },
    onSuccess: async (newChannel) => {
      await page.close();
      if (newChannel.type === ChannelType.Text) {
        navigate(`/spaces/channel/${newChannel.id}`);
        app.setSpacesDrawerOpen(false);
      }
    },
    onError: (createError: HttpException) => {
      setError(createError.errors?.[0]?.message ?? createError.message);
    },
  });

  const pickIcon = () => {
    ImagePicker.openPicker({
      mediaType: "photo",
      cropping: true,
      cropperCircleOverlay: rounded,
    })
      .then((image) =>
        setIcon({ uri: image.path, mime: image.mime ?? "image/png" }),
      )
      .catch(() => undefined)
      .finally(() => void ImagePicker.clean());
  };

  const iconRadius = rounded ? ICON_SIZE / 2 : ICON_SIZE / 4;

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
      <SheetSections>
        <View style={styles.iconSlot}>
          <Pressable
            onPress={pickIcon}
            accessibilityRole="button"
            accessibilityLabel={t("channels.create.icon")}
          >
            {icon ? (
              <Image
                source={{ uri: icon.uri }}
                style={{
                  width: ICON_SIZE,
                  height: ICON_SIZE,
                  borderRadius: iconRadius,
                }}
              />
            ) : (
              <View
                style={[
                  styles.iconPlaceholder,
                  { borderColor: theme.colors.neutral },
                ]}
              >
                <CameraIcon size={18} color={theme.typography.colors.muted} />
                <Typography level="body-xs" textColor="muted">
                  {t("channels.create.upload")}
                </Typography>
              </View>
            )}
          </Pressable>
          {icon ? (
            <Pressable
              onPress={() => setIcon(null)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("channels.create.clear")}
              style={[
                styles.removeBadge,
                { backgroundColor: theme.colors.danger },
              ]}
            >
              <XIcon size={12} weight="bold" color="#fff" />
            </Pressable>
          ) : null}
        </View>
        {icon ? (
          <SheetSection>
            <SheetRow
              label={t("channels.create.rounded")}
              switchValue={rounded}
              onPress={() => setRounded((previous) => !previous)}
            />
          </SheetSection>
        ) : null}
        <ChannelNameField
          label={t("channels.create.name")}
          autoFocus
          placeholder={t("channels.create.namePlaceholder")}
          value={name}
          onChange={setName}
          spaceId={space.id}
          icon={<ChannelIcon type={type} />}
        />
        <SheetSection label={t("channels.create.type")}>
          {CHANNEL_TYPES.map((channelType) => (
            <SheetRow
              key={channelType}
              label={
                channelType === ChannelType.Text
                  ? t("channels.create.text")
                  : t("channels.create.voice")
              }
              description={
                channelType === ChannelType.Text
                  ? t("channels.create.textDescription")
                  : t("channels.create.voiceDescription")
              }
              start={<ChannelIcon type={channelType} />}
              selectionRole="radio"
              checked={type === channelType}
              onPress={() => setType(channelType)}
            />
          ))}
        </SheetSection>
        {error ? (
          <Typography color="danger" level="body-sm">
            {error}
          </Typography>
        ) : null}
      </SheetSections>
    </SheetPage>
  );
};

export function useChannelCreatePage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("space");

  return useCallback(
    (space: Space, parent?: Channel) =>
      push(<ChannelCreatePage space={space} parent={parent} />, {
        key: `create-channel-${space.id}`,
        title: t("channels.create.title"),
      }),
    [push, t],
  );
}

const styles = StyleSheet.create({
  iconSlot: {
    alignSelf: "center",
    position: "relative",
  },
  iconPlaceholder: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: ICON_SIZE / 2,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  removeBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
});
