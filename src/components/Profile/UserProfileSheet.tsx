import { useEquippedCosmeticSpec } from "@components/Cosmetics/useEquippedCosmeticSpec";
import { IconButton } from "@components/IconButton";
import { UserProfileBody } from "@components/Profile/UserProfileBody";
import { useUserProfileView } from "@components/Profile/useUserProfileView";
import { SheetHeader, SheetHeroButton } from "@components/Sheet/SheetHeader";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSheetPage, useSheetPageScope } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { useUserActions } from "@hooks/useUserActions";
import { useUserRelationshipActions } from "@hooks/useUserRelationshipActions";
import { Snowflake, formatRestError } from "@mutualzz/client";
import { InputDefault } from "@mutualzz/ui-native";
import type { AccountStore } from "@stores/Account.store";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { User } from "@stores/objects/User";
import { useMutation } from "@tanstack/react-query";
import { isBotUser } from "@utils/botUser";
import { observer } from "mobx-react-lite";
import {
  DotsThreeIcon,
  GearIcon,
  PaperPlaneTiltIcon,
} from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface Props {
  user: User | AccountStore;
  member?: SpaceMember;
  accountMenu?: boolean;
}

const HERO_ICON_SIZE = 18;

export const UserProfileSheet = observer(
  ({ user, member, accountMenu = false }: Props) => {
    const { t } = useTranslation("common");
    const { t: tChat } = useTranslation("chat");
    const app = useAppStore();
    const { navigate } = useAppNavigation();
    const { open: openUserActions } = useUserActions();
    const pageScope = useSheetPageScope();
    const { closeAll: closeAllSheets } = useSheetPage();

    const isSelf =
      app.account?.id != null && String(app.account.id) === String(user.id);
    const isBot = isBotUser(user);
    const showAccountMenu = accountMenu && isSelf;

    const view = useUserProfileView(user, member?.spaceId);
    const { viewMember } = view;
    const frameSpec = useEquippedCosmeticSpec(
      "profileFrame",
      user.id,
      viewMember,
    );
    const framed = !!frameSpec?.layers.length;
    const setSheetTransparent = pageScope?.setTransparent;

    useEffect(() => {
      setSheetTransparent?.(framed);
    }, [framed, setSheetTransparent]);

    useEffect(() => {
      if (!isSelf) void app.relationships.resolveAll();
    }, [app.relationships, isSelf]);

    useEffect(() => {
      if (isSelf) return;
      void app.users.resolve(user.id);
    }, [app.users, isSelf, user.id]);

    const { iBlockedThem } = useUserRelationshipActions(user.id);

    const relationship = app.relationships.getForMe(user.id);
    const theyBlockedMe =
      !!relationship?.isBlocked && relationship.userId !== app.account?.id;
    const denyMessaging =
      !!user.flags?.has("System") ||
      iBlockedThem ||
      ("viewerCanDm" in user && user.viewerCanDm === false);

    const leave = async () => {
      await closeAllSheets();
    };

    const [draft, setDraft] = useState("");
    const insets = useSafeAreaInsets();
    const bottomInset = Platform.OS === "ios" ? insets.bottom : 0;

    const openActions = () => {
      const space = member ? app.spaces.get(member.spaceId) : undefined;
      openUserActions({ user, space, member, context: "profile" });
    };

    const { mutate: sendMessage, isPending: sending } = useMutation({
      mutationKey: ["profile-sheet-dm", user.id],
      mutationFn: async (messageContent: string) => {
        if (theyBlockedMe) throw new Error(tChat("cannotMessagePerson"));
        const channel = await app.channels.openDM(user.id);
        await channel.sendMessage({
          content: messageContent,
          nonce: Snowflake.generate(),
        });
        return channel;
      },
      onSuccess: async (channel) => {
        setDraft("");
        await leave();
        app.setDMDrawerOpen(false);
        navigate(`/@me/${channel.id}`);
      },
      onError: (error) => {
        app.toasts.error(formatRestError(error, tChat("cannotMessagePerson")));
      },
    });

    const displayName = viewMember?.displayName ?? user.displayName;

    const go = async (href: Parameters<typeof navigate>[0]) => {
      await leave();
      navigate(href);
    };

    const trimmedDraft = draft.trim();
    const canSend = !!trimmedDraft && !denyMessaging && !sending;
    const submitDraft = () => {
      if (canSend) sendMessage(trimmedDraft);
    };

    const openFullProfile = () =>
      void go({
        pathname: "/users/[username]",
        params: {
          username: user.username.toLowerCase(),
          ...(member ? { spaceId: member.spaceId } : {}),
        },
      });

    return (
      <UserProfileBody
        user={user}
        member={member}
        view={view}
        accountMenu={accountMenu}
        onAvatarPress={isBot ? undefined : openFullProfile}
        onCustomizeWidgets={() => void go("/settings/profile-editor")}
        cosmetics="sheet"
      >
        {!isSelf && !isBot ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              paddingHorizontal: 16,
              paddingTop: 8,
              paddingBottom: 8 + bottomInset,
              zIndex: 1,
            }}
          >
            <InputDefault
              variant="soft"
              fullWidth
              value={draft}
              onChangeText={setDraft}
              editable={!denyMessaging && !sending}
              placeholder={
                denyMessaging
                  ? tChat("composer.placeholder.blocked")
                  : tChat("composer.placeholder.dm", { name: displayName })
              }
              returnKeyType="send"
              onSubmitEditing={submitDraft}
            />
            {trimmedDraft ? (
              <IconButton
                color="primary"
                padding={10}
                disabled={!canSend}
                accessibilityLabel={tChat("feed.share.send")}
                onPress={submitDraft}
              >
                <PaperPlaneTiltIcon size={20} weight="fill" />
              </IconButton>
            ) : null}
          </View>
        ) : null}

        <SheetHeader
          variant="hero"
          depth={pageScope?.depth ?? 1}
          onBack={() => pageScope?.pop()}
          onClose={() => void leave()}
          headerRight={
            showAccountMenu ? (
              <SheetHeroButton
                accessibilityLabel={t("a11y.settings")}
                onPress={() => void go("/settings")}
              >
                <GearIcon weight="fill" size={HERO_ICON_SIZE} />
              </SheetHeroButton>
            ) : !isSelf ? (
              <SheetHeroButton
                accessibilityLabel={t("a11y.moreOptions")}
                onPress={openActions}
              >
                <DotsThreeIcon size={HERO_ICON_SIZE} weight="bold" />
              </SheetHeroButton>
            ) : undefined
          }
        />
      </UserProfileBody>
    );
  },
);
