import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { SpaceInviteBackdrop } from "@components/Space/SpaceInviteBackdrop";
import { SpaceProfilePreview } from "@components/Space/SpaceProfilePreview";
import { Space } from "@stores/objects/Space";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  InviteType,
  type APIInvite,
  type APISpace,
  type APISpaceMember,
  type HttpException,
} from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { useMutation } from "@tanstack/react-query";
import { useScaledFeedPreviewSizes } from "@utils/accessibilityLayout";
import { observer } from "mobx-react-lite";
import { CameraIcon, PlusCircleIcon } from "phosphor-react-native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleSheet, View } from "react-native";
import ImagePicker from "react-native-image-crop-picker";

const EXAMPLE_CODE = "fJ2XlEuD";
const EXAMPLE_LINK = `https://mutualzz.com/invite/${EXAMPLE_CODE}`;

const INVITE_REGEX =
  process.env.NODE_ENV === "development"
    ? /^(?:(?:https?:\/\/)?(?:www\.)?localhost:5173\/invite\/)?([A-Za-z0-9_-]{3,})$/
    : /^(?:(?:https?:\/\/)?(?:www\.)?mutualzz\.com\/invite\/)?([A-Za-z0-9_-]{3,})$/;

function extensionForMime(mime: string) {
  if (mime.includes("png")) return "png";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("webp")) return "webp";
  return "jpg";
}

function errorMessage(error: unknown, fallback: string) {
  const httpError = error as HttpException | undefined;
  return httpError?.errors?.[0]?.message ?? httpError?.message ?? fallback;
}

const SpaceCreatePage = observer(({ stayOnPage }: { stayOnPage?: boolean }) => {
  const { t } = useTranslation("auth");
  const { t: tSpace } = useTranslation("space");
  const app = useAppStore();
  const page = useSheetPage();
  const { theme } = useTheme();
  const { navigate } = useAppNavigation();
  const feedSizes = useScaledFeedPreviewSizes();
  const displayName = app.account?.displayName;
  const [name, setName] = useState(
    displayName
      ? t("onboarding.createSpace.defaultSpaceName", { displayName })
      : "",
  );
  const [iconUri, setIconUri] = useState<string | null>(null);
  const [iconMime, setIconMime] = useState("image/jpeg");
  const [error, setError] = useState<string | null>(null);

  const { mutate: createSpace, isPending } = useMutation({
    mutationFn: () => {
      const formData = new FormData();
      formData.append("name", name.trim());
      if (iconUri) {
        formData.append("icon", {
          uri: iconUri,
          type: iconMime,
          name: `space-icon.${extensionForMime(iconMime)}`,
        } as unknown as Blob);
      }
      return app.rest.postFormData<APISpace>("spaces", formData);
    },
    onSuccess: async (space) => {
      await page.close();
      if (stayOnPage) return;
      if (space.channels && space.channels.length > 1)
        navigate(`/spaces/${space.id}/${space.channels[0].id}`);
      else navigate(`/spaces/${space.id}`);
    },
    onError: (createError) =>
      setError(errorMessage(createError, tSpace("profile.genericError"))),
  });

  const pickIcon = () => {
    ImagePicker.openPicker({
      mediaType: "photo",
      cropping: true,
      cropperCircleOverlay: true,
    })
      .then((image) => {
        setIconUri(image.path);
        setIconMime(image.mime ?? "image/jpeg");
        setError(null);
      })
      .catch(() => undefined);
  };

  const clearIcon = () => {
    setIconUri(null);
    setIconMime("image/jpeg");
    setError(null);
  };

  const submit = () => {
    if (!name.trim()) {
      setError(t("onboarding.createSpace.nameRequired"));
      return;
    }
    createSpace();
  };

  const iconSize = feedSizes.sticker;

  return (
    <SheetPage
      footer={
        <View style={styles.footerRow}>
          {iconUri ? (
            <Button
              color="neutral"
              variant="soft"
              expand
              disabled={isPending}
              onPress={clearIcon}
            >
              {t("onboarding.createSpace.clear")}
            </Button>
          ) : null}
          <Button
            color="primary"
            variant="solid"
            expand={!!iconUri}
            fullWidth={!iconUri}
            disabled={isPending || !name.trim()}
            onPress={submit}
          >
            {t("onboarding.createSpace.createSpace")}
          </Button>
        </View>
      }
    >
      <View style={styles.body}>
        <Pressable
          onPress={pickIcon}
          accessibilityRole="button"
          accessibilityLabel={t("onboarding.createSpace.upload")}
          style={styles.iconPressable}
        >
          {iconUri ? (
            <Image
              source={{ uri: iconUri }}
              style={{
                width: iconSize,
                height: iconSize,
                borderRadius: iconSize / 2,
              }}
            />
          ) : (
            <Box
              style={[
                styles.iconPlaceholder,
                {
                  width: iconSize,
                  height: iconSize,
                  borderRadius: iconSize / 2,
                  borderColor: theme.colors.neutral,
                },
              ]}
            >
              <CameraIcon
                color={theme.typography.colors.primary}
                size={16}
                weight="fill"
              />
              <Typography weight="bold" level="body-xs">
                {t("onboarding.createSpace.upload")}
              </Typography>
            </Box>
          )}
        </Pressable>
        <SheetField
          label={t("onboarding.createSpace.name")}
          required
          value={name}
          onChangeText={(nextName) => {
            setError(null);
            setName(nextName);
          }}
          autoCapitalize="sentences"
          accessibilityLabel={t("onboarding.createSpace.spaceNameA11y")}
          error={error}
        />
      </View>
    </SheetPage>
  );
});

const SpaceJoinPreviewPage = observer(({ invite }: { invite: APIInvite }) => {
  const { t } = useTranslation("auth");
  const app = useAppStore();
  const page = useSheetPage();
  const { navigate } = useAppNavigation();
  const [requestError, setRequestError] = useState<string | null>(null);
  const previewSpace = invite.space;

  const { mutate: joinSpace, isPending: joining } = useMutation({
    mutationFn: async (invite: APIInvite) => ({
      invite,
      member: await app.rest.put<APISpaceMember>(
        `/spaces/${invite.space?.id}/members`,
        { channelId: invite.channelId, code: invite.code },
      ),
    }),
    onSuccess: async ({ invite, member }) => {
      if (!member) return;
      await page.close();
      if (invite.channelId)
        navigate(`/spaces/${member.spaceId}/${invite.channelId}`, {
          replace: true,
        });
      else navigate(`/spaces/${member.spaceId}`, { replace: true });
    },
    onError: (joinError) =>
      setRequestError(
        errorMessage(joinError, t("onboarding.joinSpace.inviteLinkInvalid")),
      ),
  });

  if (!previewSpace) return null;

  const isInSpace =
    !!app.spaces.get(previewSpace.id) ||
    !!previewSpace.members?.some((member) => member.userId === app.account?.id);
  const isNsfwBlocked =
    !!previewSpace.nsfw && !app.settings?.nsfwEnabled && !isInSpace;

  const goToSpace = async () => {
    await page.close();
    navigate(`/spaces/${previewSpace.id}`, { replace: true });
  };

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={
            isInSpace
              ? t("invite.goToSpace")
              : t("onboarding.joinSpace.joinSpace")
          }
          pending={joining}
          disabled={isNsfwBlocked}
          onPress={() => (isInSpace ? void goToSpace() : joinSpace(invite))}
        />
      }
    >
      <View style={styles.previewFrame}>
        <SpaceInviteBackdrop
          backgroundUrl={Space.constructInviteBackgroundUrl(
            previewSpace.id,
            previewSpace.inviteBackground,
          )}
        >
          <Box p={4} gap={3}>
            <SpaceProfilePreview
              space={previewSpace}
              name={previewSpace.name}
              bannerUrl={Space.constructBannerUrl(
                previewSpace.id,
                previewSpace.banner,
              )}
              bannerColor={previewSpace.bannerColor ?? null}
              traits={previewSpace.traits ?? []}
              gameIds={previewSpace.gameIds ?? []}
              links={
                previewSpace.showLinks === false
                  ? []
                  : (previewSpace.links ?? [])
              }
            />
            {isNsfwBlocked ? (
              <Paper style={{ borderRadius: 8 }}>
                <Box px={2} py={1}>
                  <Typography level="body-sm" style={{ textAlign: "center" }}>
                    {t("invite.nsfwBlocked")}
                  </Typography>
                </Box>
              </Paper>
            ) : null}
            {requestError ? (
              <Typography
                variant="plain"
                color="danger"
                level="body-sm"
                accessibilityLiveRegion="polite"
                style={{ textAlign: "center" }}
              >
                {requestError}
              </Typography>
            ) : null}
          </Box>
        </SpaceInviteBackdrop>
      </View>
    </SheetPage>
  );
});

const SpaceJoinPage = observer(() => {
  const { t } = useTranslation("auth");
  const app = useAppStore();
  const page = useSheetPage();
  const { navigate } = useAppNavigation();
  const [inviteLink, setInviteLink] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);

  const { mutate: getInvite, isPending: fetching } = useMutation({
    mutationFn: async () => {
      const match = inviteLink.trim().match(INVITE_REGEX);
      if (!match) {
        setFieldError(t("onboarding.joinSpace.inviteLinkInvalid"));
        return null;
      }
      return app.rest.get<APIInvite>(`/invites/${match[1]}`);
    },
    onSuccess: async (invite) => {
      if (!invite) return;
      if (Number(invite.type) === InviteType.Friend) {
        await page.close();
        navigate(`/invite/${invite.code}`, { replace: true });
        return;
      }
      if (!invite.space) return;
      page.push(<SpaceJoinPreviewPage invite={invite} />, {
        key: "space-join-preview",
        title: invite.space.name,
        size: "tall",
      });
    },
    onError: (fetchError) =>
      setRequestError(
        errorMessage(fetchError, t("onboarding.joinSpace.inviteLinkInvalid")),
      ),
  });

  const submit = () => {
    setRequestError(null);
    if (!inviteLink.trim()) {
      setFieldError(t("onboarding.joinSpace.inviteLinkEmpty"));
      return;
    }
    getInvite();
  };

  const openCreate = () =>
    page.push(<SpaceCreatePage />, {
      key: "space-create",
      title: t("onboarding.createSpace.title"),
    });

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={t("onboarding.joinSpace.joinSpace")}
          pending={fetching}
          disabled={!inviteLink.trim() || !!fieldError}
          onPress={submit}
        />
      }
    >
      <View style={styles.body}>
        <Typography level="body-sm" textColor="muted">
          {t("onboarding.joinSpace.description")}
        </Typography>
        <SheetField
          label={t("onboarding.joinSpace.inviteLink")}
          required
          value={inviteLink}
          onChangeText={(nextLink) => {
            setFieldError(null);
            setRequestError(null);
            setInviteLink(nextLink);
          }}
          autoCorrect={false}
          autoComplete="off"
          placeholder={EXAMPLE_LINK}
          error={fieldError ?? requestError}
        />
        <View>
          <Typography level="body-sm">
            {t("onboarding.joinSpace.examplesIntro")}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {EXAMPLE_CODE}
          </Typography>
          <Typography level="body-sm">
            {t("onboarding.joinSpace.or")}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {EXAMPLE_LINK}
          </Typography>
        </View>
        <SheetSection>
          <SheetRow
            label={t("onboarding.createSpace.title")}
            icon={PlusCircleIcon}
            caret
            onPress={openCreate}
          />
        </SheetSection>
      </View>
    </SheetPage>
  );
});

export function useSpaceCreateSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("auth");

  return useCallback(
    (options?: { stayOnPage?: boolean }) =>
      show(<SpaceCreatePage stayOnPage={options?.stayOnPage} />, {
        key: "space-create",
        title: t("onboarding.createSpace.title"),
      }),
    [show, t],
  );
}

export function useSpaceJoinSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("auth");

  return useCallback(
    () =>
      show(<SpaceJoinPage />, {
        key: "space-join",
        title: t("onboarding.joinSpace.title"),
      }),
    [show, t],
  );
}

const styles = StyleSheet.create({
  previewFrame: {
    borderRadius: 12,
    overflow: "hidden",
  },
  body: {
    gap: 16,
  },
  footerRow: {
    flexDirection: "row",
    gap: 8,
  },
  iconPressable: {
    alignSelf: "center",
  },
  iconPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    borderStyle: "dashed",
    borderWidth: 1,
    gap: 4,
  },
});
