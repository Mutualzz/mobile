import { Button } from "@components/Button";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { canSpaceUseVanity } from "@mutualzz/bitfield";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { spaceVanityQueryKey, useSpaceVanity } from "./useSpaceVanity";

const PITCH_MIN_LENGTH = 20;
const PITCH_MAX_LENGTH = 1000;

interface Props {
  space: Space;
}

export const SpacePartnerSection = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const queryClient = useQueryClient();
  const [pitch, setPitch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { data } = useSpaceVanity(space);

  const { mutate: submit, isPending } = useMutation({
    mutationKey: ["space-partner-apply", space.id],
    mutationFn: async () => {
      const ack = await app.gateway.submitPartnerApplication(
        space.id,
        pitch.trim(),
      );
      if (!ack.ok) throw new Error(ack.message);
    },
    onSuccess: () => {
      setPitch("");
      setError(null);
      app.toasts.success(t("partner.submitted"));
      void queryClient.invalidateQueries({
        queryKey: spaceVanityQueryKey(space.id),
      });
    },
    onError: (exception: Error) =>
      setError(exception.message || t("profile.genericError")),
  });

  if (canSpaceUseVanity(space.flags.toBigInt()))
    return (
      <SettingsSection
        title={t("nav.pages.partner")}
        description={t("partner.active")}
      />
    );

  if (!data) return null;

  const { application, canReapplyAt } = data;
  const pending = application?.status === "pending";
  const rejected = application?.status === "rejected";
  const canApply =
    !pending &&
    (!canReapplyAt || Date.now() > new Date(canReapplyAt).getTime());

  return (
    <SettingsSection
      title={t("partner.title")}
      description={pending ? t("partner.pending") : t("partner.description")}
    >
      {rejected ? (
        <Box style={styles.column}>
          <Typography level="body-sm">
            {canApply
              ? t("partner.rejected")
              : t("partner.rejectedUntil", {
                  date: new Date(canReapplyAt ?? "").toLocaleDateString(
                    undefined,
                    { month: "short", day: "numeric", year: "numeric" },
                  ),
                })}
          </Typography>
          {application?.staffResponse ? (
            <Typography level="body-sm" textColor="muted">
              {t("partner.response", { text: application.staffResponse })}
            </Typography>
          ) : null}
        </Box>
      ) : null}
      {canApply ? (
        <Box style={styles.form}>
          <InputDefault
            fullWidth
            multiline
            value={pitch}
            maxLength={PITCH_MAX_LENGTH}
            editable={!isPending}
            accessibilityLabel={t("partner.title")}
            placeholder={t("partner.placeholder")}
            onChangeText={(value) => {
              setError(null);
              setPitch(value);
            }}
            style={styles.pitch}
          />
          {error ? (
            <Typography variant="plain" color="danger" level="body-sm">
              {error}
            </Typography>
          ) : null}
          <Box style={styles.actions}>
            <Button
              disabled={isPending || pitch.trim().length < PITCH_MIN_LENGTH}
              onPress={() => submit()}
            >
              {t("partner.submit")}
            </Button>
          </Box>
        </Box>
      ) : null}
    </SettingsSection>
  );
});

const styles = StyleSheet.create({
  column: {
    gap: 4,
  },
  form: {
    gap: 12,
  },
  pitch: {
    minHeight: 110,
    textAlignVertical: "top",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
});
