import { SettingsToggleRow } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APIChannel, APISpace } from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

type Props =
  | { kind: "space"; space: Space }
  | { kind: "channel"; channel: Channel };

export const NsfwFlagToggle = observer((props: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const current =
    props.kind === "space" ? props.space.nsfw : props.channel.nsfw;

  const { mutate: updateNsfw, isPending } = useMutation({
    mutationKey: [
      "update-nsfw",
      props.kind,
      props.kind === "space" ? props.space.id : props.channel.id,
    ],
    mutationFn: async (nsfw: boolean) => {
      if (props.kind === "space") {
        const updated = await app.rest.patch<APISpace, { nsfw: boolean }>(
          `/spaces/${props.space.id}`,
          { nsfw },
        );
        props.space.update(updated);
        return;
      }
      const updated = await app.rest.patch<APIChannel, { nsfw: boolean }>(
        `/channels/${props.channel.id}`,
        { nsfw },
      );
      props.channel.space?.updateChannel(updated);
    },
    onError: (error) =>
      app.toasts.error(formatRestError(error, tCommon("errors.unknown"))),
  });

  const canMarkNsfw = current || !!app.settings?.nsfwEnabled;
  const isSpace = props.kind === "space";
  const lockedByStaff = isSpace
    ? props.space.nsfwLockedByStaff
    : props.channel.nsfwLockedByStaff;

  return (
    <SettingsToggleRow
      title={t(isSpace ? "nsfwSetting.spaceTitle" : "nsfwSetting.channelTitle")}
      description={
        lockedByStaff
          ? t("nsfwSetting.lockedByStaff")
          : canMarkNsfw
            ? t(
                isSpace
                  ? "nsfwSetting.spaceDescription"
                  : "nsfwSetting.channelDescription",
              )
            : t("nsfwSetting.needsNsfw")
      }
      checked={current}
      disabled={isPending || !canMarkNsfw || lockedByStaff}
      onChange={(checked) => updateNsfw(checked)}
    />
  );
});
