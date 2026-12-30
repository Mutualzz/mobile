import { Button } from "@components/Button";
import { CheckboxRow } from "@components/Developers/CheckboxRow";
import { Paper } from "@components/Paper";
import { SheetHostBootstrap } from "@components/SheetHost/SheetHostBootstrap";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { InviteCardSkeleton } from "@components/Skeletons";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { UserAvatar } from "@components/User/UserAvatar";
import { SettingsTabs } from "@components/UserSettings/SettingsField";
import { useBotInstall } from "@hooks/useBotInstall";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import { useAppStore } from "@hooks/useStores";
import { USER_APPS_QUERY_KEY, useUserApps } from "@hooks/useUserApps";
import {
  applicationBotFlags,
  BitField,
  type PermissionFlag,
  permissionFlags,
} from "@mutualzz/bitfield";
import { formatRestError, prepareSpaceHubNavigation } from "@mutualzz/client";
import {
  type APIUserApp,
  ApplicationIntegrationType,
  type Snowflake,
} from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { pickBotInviteSearch, readBotInvite } from "@utils/botInvite";
import { permissionLabel } from "@utils/permissionLabels";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SPACE_ICON_SIZE = 24;
const { SpaceInstall, UserInstall } = ApplicationIntegrationType;

const AuthorizeBot = observer(() => {
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const { t: tChat } = useTranslation("chat");
  const app = useAppStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const openOptions = useSettingsOptionSheet();
  const params = useLocalSearchParams();
  const search = useMemo(() => pickBotInviteSearch(params), [params]);
  const invite = readBotInvite(search);
  const [chosenSpaceId, setChosenSpaceId] = useState<Snowflake | null>(null);
  const [chosenType, setChosenType] =
    useState<ApplicationIntegrationType | null>(null);
  const queryClient = useQueryClient();
  const { data: userApps } = useUserApps();
  const [removedFlags, setRemovedFlags] = useState<PermissionFlag[]>([]);
  const {
    data: install,
    error,
    isLoading,
  } = useBotInstall(invite?.applicationId);

  const mustContinueLater = !app.token || app.needsOnboarding;

  useEffect(() => {
    app.setPendingBotInvite(mustContinueLater ? search : null);
  }, [app, mustContinueLater, search]);

  const botName = install?.bot.globalName ?? install?.application.name ?? "";
  const manageableSpaces = app.spaces.positioned.filter((space) =>
    space.members.me?.hasPermission("ManageSpace"),
  );
  const selectableSpaces = invite?.isSpaceFixed
    ? manageableSpaces.filter(({ id }) => id === invite.spaceId)
    : manageableSpaces;
  const space =
    selectableSpaces.length === 1
      ? selectableSpaces[0]
      : selectableSpaces.find(
          ({ id }) => id === (chosenSpaceId ?? invite?.spaceId),
        );
  const me = space?.members.me;

  const linkType = invite?.isSpaceFixed
    ? SpaceInstall
    : (invite?.integrationType ?? null);
  const choices = [SpaceInstall, UserInstall].filter(
    (type) =>
      install?.integrationTypes.includes(type) &&
      (linkType === null || type === linkType),
  );
  const defaultType =
    manageableSpaces.length === 0 && choices.includes(UserInstall)
      ? UserInstall
      : choices[0];
  const isUserInstall = (chosenType ?? defaultType) === UserInstall;
  const isInMyApps = !!userApps?.some(
    ({ application }) => application.id === invite?.applicationId,
  );
  const isUnavailable = !!install && choices.length === 0;

  const requestedFlags = BitField.fromString(
    permissionFlags,
    invite?.permissions ?? install?.defaultPermissions ?? "0",
  ).toArray();
  const canGrant = (flag: PermissionFlag) =>
    !me ||
    space?.ownerId === me.userId ||
    me.hasPermission("Administrator") ||
    me.hasPermission(flag);
  const grantedFlags = requestedFlags.filter(
    (flag) => !removedFlags.includes(flag) && canGrant(flag),
  );

  const { mutate: addBot, isPending: adding } = useMutation({
    mutationFn: async (target: { id: Snowflake; name: string }) => {
      await app.rest.post(`/spaces/${target.id}/bots`, {
        applicationId: invite?.applicationId,
        permissions: BitField.fromBits(permissionFlags, 0n)
          .add(...grantedFlags)
          .toString(),
      });
      return target;
    },
    onSuccess: ({ id, name }) => {
      app.toasts.success(t("addBot.added", { name: botName, space: name }));
      prepareSpaceHubNavigation(app, id);
      app.channels.setPreferredActive();
      router.dismissTo(`/spaces/${id}`);
    },
    onError: (addError) =>
      app.toasts.error(formatRestError(addError, t("addBot.failed"))),
  });

  const { mutate: addToMyApps, isPending: addingToMyApps } = useMutation({
    mutationFn: () =>
      app.rest.put<APIUserApp>(`/@me/apps/${invite?.applicationId}`, {}),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: USER_APPS_QUERY_KEY });
      app.toasts.success(t("addBot.addedToMyApps", { name: botName }));
      leave();
    },
    onError: (addError) =>
      app.toasts.error(formatRestError(addError, t("addBot.failed"))),
  });
  const isBusy = adding || addingToMyApps;

  if (!app.token) return <Redirect href="/login" />;
  if (app.needsOnboarding) return <Redirect href="/onboarding" />;

  const readsMessages =
    !!install &&
    BitField.fromString(applicationBotFlags, install.flags).has(
      "MessageContent",
    );

  const toggleFlag = (flag: PermissionFlag) =>
    setRemovedFlags((previous) =>
      previous.includes(flag)
        ? previous.filter((removed) => removed !== flag)
        : [...previous, flag],
    );

  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  const chooseSpace = () =>
    openOptions({
      key: "add-bot-space",
      title: t("addBot.chooseSpace"),
      options: selectableSpaces.map(({ id, name }) => ({
        value: id,
        label: name,
      })),
      selected: space?.id ?? "",
      onSelect: setChosenSpaceId,
    });

  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
      }}
    >
      <Box p={4}>
        <Paper style={{ borderRadius: 12 }}>
          <Box p={5} gap={4}>
            {isLoading ? <InviteCardSkeleton label={tChat("loading")} /> : null}

            {error || !invite || isUnavailable ? (
              <>
                <Typography style={{ textAlign: "center" }}>
                  {invite && error
                    ? formatRestError(error, t("addBot.failed"))
                    : t("addBot.invalidLink")}
                </Typography>
                <Button color="neutral" fullWidth onPress={leave}>
                  {tCommon("back")}
                </Button>
              </>
            ) : null}

            {install && !isUnavailable ? (
              <>
                <Box alignItems="center" gap={2}>
                  <UserAvatar user={install.bot} size={64} />
                  <Typography
                    level="title-md"
                    weight="bold"
                    style={{ textAlign: "center" }}
                  >
                    {t(isUserInstall ? "addBot.userTitle" : "addBot.title", {
                      name: botName,
                    })}
                  </Typography>
                  <Typography
                    level="body-sm"
                    textColor="secondary"
                    style={{ textAlign: "center" }}
                  >
                    {isUserInstall
                      ? t("addBot.userHint")
                      : readsMessages
                        ? t("addBot.readsMessages")
                        : t("addBot.readsMentions")}
                  </Typography>
                </Box>

                {choices.length > 1 ? (
                  <SettingsTabs
                    tabs={choices.map((type) => ({
                      id: type === UserInstall ? "user" : "space",
                      label: t(
                        type === UserInstall
                          ? "addBot.toMyApps"
                          : "addBot.toSpace",
                      ),
                    }))}
                    value={isUserInstall ? "user" : "space"}
                    onChange={(id) =>
                      setChosenType(id === "user" ? UserInstall : SpaceInstall)
                    }
                  />
                ) : null}

                {isUserInstall ? null : selectableSpaces.length === 0 ? (
                  <Typography textColor="muted" style={{ textAlign: "center" }}>
                    {invite?.isSpaceFixed
                      ? t("addBot.fixedSpace")
                      : t("addBot.noSpaces")}
                  </Typography>
                ) : (
                  <SheetSection>
                    <SheetRow
                      label={space?.name ?? t("addBot.chooseSpace")}
                      start={
                        space ? (
                          <SpaceIcon space={space} size={SPACE_ICON_SIZE} />
                        ) : undefined
                      }
                      caret={selectableSpaces.length > 1}
                      onPress={
                        selectableSpaces.length > 1 && !adding
                          ? chooseSpace
                          : undefined
                      }
                    />
                  </SheetSection>
                )}

                {!isUserInstall && requestedFlags.length > 0 ? (
                  <Box gap={3}>
                    <Typography level="body-sm" weight="bold">
                      {t("addBot.permissions")}
                    </Typography>
                    {requestedFlags.map((flag) => {
                      const isGrantable = canGrant(flag);

                      return (
                        <CheckboxRow
                          key={flag}
                          title={permissionLabel(flag, t)}
                          description={
                            isGrantable
                              ? undefined
                              : t("addBot.missingPermission")
                          }
                          checked={grantedFlags.includes(flag)}
                          disabled={!isGrantable || adding}
                          onChange={() => toggleFlag(flag)}
                        />
                      );
                    })}
                  </Box>
                ) : null}

                <Box flexDirection="row" gap={2}>
                  <Button
                    color="neutral"
                    expand
                    disabled={isBusy}
                    onPress={leave}
                  >
                    {tCommon("cancel")}
                  </Button>
                  <Button
                    color="success"
                    expand
                    loading={isBusy}
                    disabled={isBusy || (isUserInstall ? isInMyApps : !space)}
                    onPress={() => {
                      if (isUserInstall) addToMyApps();
                      else if (space) addBot(space);
                    }}
                  >
                    {t(
                      isUserInstall && isInMyApps
                        ? "addBot.alreadyAdded"
                        : "addBot.add",
                    )}
                  </Button>
                </Box>
              </>
            ) : null}
          </Box>
        </Paper>
      </Box>
    </ScrollView>
  );
});

export default function AuthorizeBotScreen() {
  return (
    <SheetHostBootstrap id="authorize-bot" priority={1}>
      <AuthorizeBot />
    </SheetHostBootstrap>
  );
}
