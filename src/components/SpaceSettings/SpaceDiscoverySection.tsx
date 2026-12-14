import { Button } from "@components/Button";
import { DiscoveryRequirementList } from "@components/Explore/DiscoveryRequirementList";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import type { APISpaceDiscoveryState } from "@mutualzz/types";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const PITCH_MIN_LENGTH = 20;
const PITCH_MAX_LENGTH = 1000;

export const spaceDiscoveryQueryKey = (spaceId: string) =>
  ["space-discovery", spaceId] as const;

interface Props {
  space: Space;
}

export const SpaceDiscoverySection = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const queryClient = useQueryClient();
  const [pitch, setPitch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data, error: loadError } = useQuery({
    queryKey: spaceDiscoveryQueryKey(space.id),
    queryFn: () =>
      app.rest.get<APISpaceDiscoveryState>(`/spaces/${space.id}/discovery`),
  });

  const storeState = (state: APISpaceDiscoveryState) =>
    queryClient.setQueryData(spaceDiscoveryQueryKey(space.id), state);

  const { mutate: apply, isPending: isApplying } = useMutation({
    mutationKey: ["space-discovery-apply", space.id],
    mutationFn: () =>
      app.rest.post<APISpaceDiscoveryState>(`/spaces/${space.id}/discovery`, {
        pitch: pitch.trim(),
      }),
    onSuccess: (state) => {
      storeState(state);
      setPitch("");
      setError(null);
      app.toasts.success(t("discovery.submitted"));
    },
    onError: (exception: Error) =>
      setError(exception.message || t("profile.genericError")),
  });

  const { mutate: withdraw, isPending: isWithdrawing } = useMutation({
    mutationKey: ["space-discovery-withdraw", space.id],
    mutationFn: () =>
      app.rest.delete<APISpaceDiscoveryState>(`/spaces/${space.id}/discovery`),
    onSuccess: storeState,
    onError: (exception: Error) =>
      app.toasts.error(exception.message || t("profile.genericError")),
  });

  if (loadError)
    return (
      <Typography variant="plain" color="danger" level="body-sm">
        {loadError.message}
      </Typography>
    );

  if (!data) return null;

  const { application, requirements, canApply, canReapplyAt, listed } = data;
  const status = application?.status;
  const isPending = status === "pending";
  const isListed = status === "approved" && listed;
  const statusDescription = isListed
    ? t("discovery.listed")
    : isPending
      ? t("discovery.pending")
      : t("discovery.description");
  const reapplyDate = canReapplyAt
    ? new Date(canReapplyAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <Box gap={4}>
      <SettingsSection
        title={t("discovery.title")}
        description={statusDescription}
      >
        {status === "rejected" || status === "delisted" ? (
          <Box gap={0.5}>
            <Typography level="body-sm">
              {status === "delisted"
                ? t("discovery.delisted")
                : reapplyDate
                  ? t("discovery.rejectedUntil", { date: reapplyDate })
                  : t("discovery.rejected")}
            </Typography>
            {application?.staffResponse ? (
              <Typography level="body-sm" textColor="muted">
                {t("discovery.response", { text: application.staffResponse })}
              </Typography>
            ) : null}
          </Box>
        ) : null}
        {isPending || isListed ? (
          <Box flexDirection="row">
            <Button
              color="danger"
              variant="soft"
              disabled={isWithdrawing}
              onPress={() => withdraw()}
            >
              {isListed ? t("discovery.unlist") : t("discovery.withdraw")}
            </Button>
          </Box>
        ) : null}
      </SettingsSection>

      {!isPending && !isListed ? (
        <SettingsSection
          title={t("discovery.requirementsTitle")}
          description={t("discovery.requirementsDescription")}
        >
          <DiscoveryRequirementList requirements={requirements} />
        </SettingsSection>
      ) : null}

      {canApply ? (
        <SettingsSection
          title={t("discovery.applyTitle")}
          description={t("discovery.applyDescription")}
        >
          <Box gap={3}>
            <InputDefault
              fullWidth
              multiline
              value={pitch}
              maxLength={PITCH_MAX_LENGTH}
              editable={!isApplying}
              accessibilityLabel={t("discovery.applyTitle")}
              placeholder={t("discovery.placeholder")}
              onChangeText={(value) => {
                setError(null);
                setPitch(value);
              }}
              style={{ minHeight: 110, textAlignVertical: "top" }}
            />
            {error ? (
              <Typography variant="plain" color="danger" level="body-sm">
                {error}
              </Typography>
            ) : null}
            <Box flexDirection="row" justifyContent="flex-end">
              <Button
                disabled={isApplying || pitch.trim().length < PITCH_MIN_LENGTH}
                onPress={() => apply()}
              >
                {t("discovery.submit")}
              </Button>
            </Box>
          </Box>
        </SettingsSection>
      ) : null}
    </Box>
  );
});
