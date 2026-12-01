import { Button } from "@components/Button";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import type { APISpace, HttpException } from "@mutualzz/types";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import { Invite } from "@stores/objects/Invite";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  space: Space;
}

export const SpaceVanitySection = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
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
    },
    onError: (exception: HttpException) => {
      setError(
        exception.errors?.[0]?.message ??
          exception.message ??
          t("profile.genericError"),
      );
    },
  });

  const copyLink = async () => {
    if (!space.vanityCode) return;
    await Clipboard.setStringAsync(Invite.constructUrl(space.vanityCode));
    setCopied(true);
    if (copiedTimer.current) clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(false), 2000);
  };

  const canSave =
    !saving && normalizedCode !== "" && normalizedCode !== space.vanityCode;

  return (
    <SettingsSection
      title={t("vanity.title")}
      description={t("vanity.description")}
    >
      <InputDefault
        fullWidth
        value={code}
        maxLength={32}
        editable={!saving}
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
      <Box
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "flex-end",
          gap: 8,
        }}
      >
        {space.vanityCode && (
          <>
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
            <Button
              size="sm"
              color="danger"
              variant="soft"
              disabled={saving}
              onPress={() => saveCode("")}
            >
              {t("vanity.remove")}
            </Button>
          </>
        )}
        <Button
          size="sm"
          disabled={!canSave}
          onPress={() => saveCode(normalizedCode)}
        >
          {t("vanity.save")}
        </Button>
      </Box>
    </SettingsSection>
  );
});
