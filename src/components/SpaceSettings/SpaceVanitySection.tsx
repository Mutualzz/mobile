import { ChannelName } from "@components/Channel/ChannelName";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { SettingsDraft } from "@contexts/SettingsDrafts.context";
import { Button } from "@components/Button";
import {
  SettingsSection,
  SettingsSelectRow,
} from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import { canSpaceUseVanity } from "@mutualzz/bitfield";
import type { APISpace, HttpException } from "@mutualzz/types";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import { Invite } from "@stores/objects/Invite";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { spaceVanityQueryKey, useSpaceVanity } from "./useSpaceVanity";

const AUTOMATIC = "automatic";

interface Props {
  space: Space;
}

export const SpaceVanitySection = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const queryClient = useQueryClient();
  const openPicker = useSettingsOptionSheet();
  const { data: vanityInfo } = useSpaceVanity(space);
  const [code, setCode] = useState(space.vanityCode ?? "");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setCode(space.vanityCode ?? "");
    setError(null);
  }, [space.vanityCode]);

  useEffect(
    () => () => {
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
    },
    [],
  );

  const normalizedCode = code.trim().toLowerCase();

  const { mutate: saveCode, isPending: saving } = useMutation({
    mutationKey: ["space-vanity", space.id],
    mutationFn: (vanityCode: string) => {
      const formData = new FormData();
      formData.append("vanityCode", vanityCode);
      return app.rest.patchFormData<APISpace>(`/spaces/${space.id}`, formData);
    },
    onSuccess: (updated) => {
      space.update(updated);
      setError(null);
      app.toasts.success(t("vanity.updated"));
      void queryClient.invalidateQueries({
        queryKey: spaceVanityQueryKey(space.id),
      });
    },
    onError: (exception: HttpException) => {
      setError(
        exception.errors?.[0]?.message ??
          exception.message ??
          t("profile.genericError"),
      );
    },
  });

  const { mutate: saveChannel } = useMutation({
    mutationKey: ["space-vanity-channel", space.id],
    mutationFn: (vanityChannelId: string) => {
      const formData = new FormData();
      formData.append("vanityChannelId", vanityChannelId);
      return app.rest.patchFormData<APISpace>(`/spaces/${space.id}`, formData);
    },
    onSuccess: (updated) => {
      space.update(updated);
      app.toasts.success(t("vanity.updated"));
    },
    onError: (exception: HttpException) =>
      app.toasts.error(exception.message || t("profile.genericError")),
  });

  const copyLink = async () => {
    if (!space.vanityCode) return;
    await Clipboard.setStringAsync(Invite.constructUrl(space.vanityCode));
    setCopied(true);
    if (copiedTimer.current) clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(false), 2000);
  };

  const active = canSpaceUseVanity(space.flags.toBigInt());
  const dirty = active && normalizedCode !== (space.vanityCode ?? "");
  const textChannels = space.channels.filter(
    (channel) => channel.isTextChannel,
  );
  const landingChannel = space.vanityChannelId
    ? textChannels.find((channel) => channel.id === space.vanityChannelId)
    : undefined;

  const openLandingPicker = () =>
    openPicker({
      key: `vanity-landing-${space.id}`,
      title: t("vanity.landingChannel"),
      caption: t("vanity.landingHint"),
      options: [
        { value: AUTOMATIC, label: t("vanity.landingAutomatic") },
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
      selected: space.vanityChannelId ?? AUTOMATIC,
      onSelect: (value) => saveChannel(value === AUTOMATIC ? "" : value),
    });

  return (
    <>
      <SettingsDraft
        dirty={dirty}
        saving={saving}
        canSave={normalizedCode !== ""}
        onSave={() => saveCode(normalizedCode)}
        onReset={() => {
          setCode(space.vanityCode ?? "");
          setError(null);
        }}
      />
      <SettingsSection
        title={t("vanity.title")}
        description={active ? t("vanity.description") : t("vanity.inactive")}
      >
        <InputDefault
          fullWidth
          value={code}
          maxLength={32}
          editable={!saving && active}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={t("vanity.title")}
          onChangeText={(value) => {
            setError(null);
            setCode(value);
          }}
        />
        {space.vanityCode && (
          <Typography level="body-xs" textColor="muted">
            {Invite.constructUrl(space.vanityCode)}
          </Typography>
        )}
        {error && (
          <Typography variant="plain" color="danger" level="body-sm">
            {error}
          </Typography>
        )}
        {space.vanityCode && (
          <Box
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: "flex-end",
              gap: 8,
            }}
          >
            {active ? (
              <Button
                size="sm"
                color="neutral"
                variant="soft"
                onPress={() => void copyLink()}
              >
                {copied
                  ? t("invites.copiedToClipboard")
                  : t("invites.copyInviteUrl")}
              </Button>
            ) : null}
            <Button
              size="sm"
              color="danger"
              variant="soft"
              disabled={saving}
              onPress={() => saveCode("")}
            >
              {t("vanity.remove")}
            </Button>
          </Box>
        )}
        {active && space.vanityCode ? (
          <>
            <SettingsSelectRow
              title={t("vanity.landingChannel")}
              description={t("vanity.landingHint")}
              value={
                landingChannel
                  ? `#${markdownToPlainText(landingChannel.name)}`
                  : t("vanity.landingAutomatic")
              }
              valueNode={
                landingChannel ? (
                  <ChannelName
                    hash
                    name={landingChannel.name}
                    spaceId={landingChannel.spaceId}
                    level="body-sm"
                  />
                ) : undefined
              }
              onPress={openLandingPicker}
            />
            {vanityInfo ? (
              <Typography level="body-xs" textColor="muted">
                {t("vanity.joins", {
                  total: vanityInfo.uses.toLocaleString(),
                })}
              </Typography>
            ) : null}
          </>
        ) : null}
      </SettingsSection>
    </>
  );
});
