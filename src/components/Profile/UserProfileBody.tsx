import { Button } from "@components/Button";
import { BotTag } from "@components/User/BotTag";
import { shownProfileWidgets } from "@components/Profile/widgets/profileWidgetModel";
import { CosmeticPressScope } from "@components/Cosmetics/CosmeticMotion";
import {
  CosmeticProfileFrame,
  scaledFrameCardRadius,
} from "@components/Cosmetics/CosmeticFrame";
import type { AvatarCosmeticOverrides } from "@components/Cosmetics/CosmeticDecoration";
import { CosmeticProfileEffect } from "@components/Cosmetics/CosmeticProfileEffect";
import { useEquippedCosmeticSpec } from "@components/Cosmetics/useEquippedCosmeticSpec";
import { CustomStatusDisplay } from "@components/CustomStatus/CustomStatusDisplay";
import { IconButton } from "@components/IconButton";
import { ProfileBackgroundLayer } from "@components/Profile/shared/ProfileBackgroundLayer";
import { ProfileBlockImage } from "@components/Profile/shared/ProfileBlockImage";
import { ProfileConnectionsRow } from "@components/Profile/shared/ProfileConnectionsRow";
import { ProfileMarkdownContent } from "@components/Profile/shared/ProfileMarkdownContent";
import {
  ProfileScrim,
  solidSurfaceColor,
} from "@components/Profile/shared/ProfileScrim";
import { ProfileViewSwitchLine } from "@components/Profile/shared/ProfileViewSwitchLine";
import { RecentActivitiesSection } from "@components/Profile/shared/RecentActivitiesSection";
import { ProfileViewMemberContext } from "@components/Profile/shared/useSpaceProfileView";
import type { UserProfileViewState } from "@components/Profile/useUserProfileView";
import { UserPresenceCard } from "@components/Profile/UserPresenceCard";
import { UserRolesCard } from "@components/Profile/UserRolesCard";
import { ProfileWidgetGrid } from "@components/Profile/widgets/ProfileWidgetGrid";
import { ProfileWidgetsEmptyViewer } from "@components/Profile/widgets/ProfileWidgetsEmptyViewer";
import { isVisitorVisibleWidget } from "@components/Profile/widgets/profileWidget.constants";
import { ScopedFont } from "@components/Theme/AppFontProvider";
import { ScopedTheme } from "@components/Theme/ScopedTheme";
import { useCustomStatusPage } from "@components/User/CustomStatusPage";
import { useStatusPage } from "@components/User/StatusPage";
import { UserAvatar } from "@components/User/UserAvatar";
import { UserBadges } from "@components/User/UserBadges";
import { UserDisplayName } from "@components/User/UserDisplayName";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { useAddBot } from "@hooks/useAddBot";
import { useAppStore } from "@hooks/useStores";
import {
  getNonCustomActivities,
  hasCustomStatusContent,
} from "@mutualzz/client";
import type { ProfileHeaderBlock } from "@mutualzz/types";
import {
  Box,
  Divider,
  Skeleton,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import type { AccountStore } from "@stores/Account.store";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { User } from "@stores/objects/User";
import { useScaledProfileMetrics } from "@utils/accessibilityLayout";
import { isBotUser } from "@utils/botUser";
import { observer } from "mobx-react-lite";
import { ScrollIcon, TrashIcon } from "phosphor-react-native";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedRef,
  useScrollOffset,
} from "react-native-reanimated";
import {
  WidgetBlurTarget,
  WidgetViewportContext,
} from "@components/Profile/widgets/widgetAppearance";

const DEFAULT_BANNER_HEIGHT_PERCENT = 58;

interface Props {
  user: User | AccountStore;
  member?: SpaceMember;
  view: UserProfileViewState;
  accountMenu?: boolean;
  onAvatarPress?: () => void;
  onCustomizeWidgets: () => void;
  cosmetics?: "sheet" | "page";
  cosmeticOverrides?: AvatarCosmeticOverrides;
  children?: ReactNode;
}

const cosmeticOverride = (
  overrides: AvatarCosmeticOverrides | undefined,
  kind: keyof AvatarCosmeticOverrides,
) => (overrides && kind in overrides ? (overrides[kind] ?? null) : undefined);

export const UserProfileBody = observer(
  ({
    user,
    member,
    view,
    accountMenu = false,
    onAvatarPress,
    onCustomizeWidgets,
    cosmetics,
    cosmeticOverrides,
    children,
  }: Props) => {
    const { t } = useTranslation("common");
    const app = useAppStore();
    const { theme: appTheme } = useTheme();
    const scrollRef = useAnimatedRef<Animated.ScrollView>();
    const scrollOffset = useScrollOffset(scrollRef);
    const blurTargetRef = useRef<View | null>(null);
    const [viewportHeight, setViewportHeight] = useState(0);
    const widgetViewport = useMemo(
      () => ({ scrollRef, scrollOffset, blurTarget: blurTargetRef }),
      [scrollRef, scrollOffset],
    );
    const profileMetrics = useScaledProfileMetrics();
    const prefersReducedMotion = usePrefersReducedMotion();
    const avatarOverlap = profileMetrics.avatarSize / 2;
    const openStatusPage = useStatusPage();
    const openCustomStatusPage = useCustomStatusPage();

    const {
      isSelf,
      profileRestricted,
      profileLoading,
      displayProfile,
      spaceView,
      viewMember,
      scopedTheme,
    } = view;
    const theme = scopedTheme ?? appTheme;
    const isBot = isBotUser(user);
    const { canAddBot, openAddPage } = useAddBot(user.id, isBot);
    const showAccountMenu = accountMenu && isSelf;
    const avatarAction = showAccountMenu ? openStatusPage : onAvatarPress;

    const frameSpec = useEquippedCosmeticSpec(
      "profileFrame",
      cosmetics === "sheet" ? user.id : null,
      viewMember,
      cosmetics === "sheet"
        ? cosmeticOverride(cosmeticOverrides, "profileFrame")
        : undefined,
    );
    const framed = !!frameSpec?.layers.length;
    const profileEffect = cosmetics ? (
      <CosmeticProfileEffect
        userId={user.id}
        member={viewMember}
        specOverride={cosmeticOverride(cosmeticOverrides, "profileEffect")}
        zIndex={cosmetics === "page" ? 10000 : 5}
        onProfilePage={cosmetics === "page"}
      />
    ) : null;

    const shownPronouns = spaceView.showingSpace
      ? displayProfile?.pronouns
      : (user.pronouns ?? displayProfile?.pronouns);
    const bannerUrl = profileRestricted
      ? undefined
      : displayProfile?.constructBannerUrl(
          undefined,
          undefined,
          !prefersReducedMotion && !!displayProfile.banner?.startsWith("a_"),
        );
    const displayName = viewMember?.displayName ?? user.displayName;
    const presence = profileRestricted ? undefined : app.presence.get(user.id);
    const customActivity = presence?.activities.find(
      (activity) => activity.type === "custom",
    );
    const customStatusText = isSelf
      ? app.customStatus.effectiveText
      : (customActivity?.state ?? customActivity?.name ?? "");
    const customStatusEmoji = isSelf
      ? app.customStatus.effectiveEmoji
      : (customActivity?.emoji ?? null);
    const hasCustomStatus = hasCustomStatusContent(
      customStatusText,
      customStatusEmoji,
    );
    const headerBlock = displayProfile?.blocks.find(
      (block): block is ProfileHeaderBlock => block.type === "header",
    );

    const profileWidgets = displayProfile
      ? shownProfileWidgets(displayProfile)
      : [];

    const hasWidget = (type: string) =>
      profileWidgets.some((block) => block.type === type);

    const isPresenceActive =
      presence?.status === "online" ||
      presence?.status === "idle" ||
      presence?.status === "dnd";
    const liveActivities =
      isPresenceActive && presence ? getNonCustomActivities(presence) : [];

    const bannerHeight = useMemo(() => {
      const bannerHeightPercent =
        headerBlock?.bannerHeight ?? DEFAULT_BANNER_HEIGHT_PERCENT;
      return Math.min(
        profileMetrics.maxBannerHeight,
        Math.max(
          profileMetrics.minBannerHeight,
          Math.round(
            (bannerHeightPercent / DEFAULT_BANNER_HEIGHT_PERCENT) *
              profileMetrics.baseBannerHeight,
          ),
        ),
      );
    }, [headerBlock?.bannerHeight, profileMetrics]);

    return (
      <ScopedTheme theme={scopedTheme ?? appTheme}>
        <ScopedFont
          family={profileRestricted ? null : displayProfile?.pageFontFamily}
          ownerUserId={user.id}
        >
          <CosmeticPressScope style={{ flex: 1, width: "100%", minHeight: 0 }}>
            <CosmeticProfileFrame
              spec={framed ? frameSpec : null}
              style={{ flex: 1, minHeight: 0 }}
              cardStyle={{ flex: 1, minHeight: 0 }}
            >
              <View
                style={{
                  flex: 1,
                  width: "100%",
                  minHeight: 0,
                  overflow: "hidden",
                  backgroundColor: theme.colors.surface,
                  ...(framed
                    ? { borderRadius: scaledFrameCardRadius(frameSpec) }
                    : null),
                }}
              >
                <WidgetViewportContext.Provider value={widgetViewport}>
                  <Animated.ScrollView
                    ref={scrollRef}
                    style={{ flex: 1 }}
                    showsVerticalScrollIndicator={false}
                    nestedScrollEnabled
                    keyboardShouldPersistTaps="handled"
                    scrollEventThrottle={16}
                    onLayout={(event) => {
                      const { height } = event.nativeEvent.layout;
                      setViewportHeight((current) =>
                        current === height ? current : height,
                      );
                    }}
                  >
                    <View style={{ minHeight: viewportHeight }}>
                      <WidgetBlurTarget targetRef={blurTargetRef}>
                        {displayProfile && !profileRestricted ? (
                          <ProfileBackgroundLayer
                            profile={displayProfile}
                            firstScreenHeight={viewportHeight}
                          />
                        ) : null}
                      </WidgetBlurTarget>
                      <View style={{ position: "relative", zIndex: 1 }}>
                        <View style={{ marginBottom: avatarOverlap + 12 }}>
                          <View
                            style={{
                              height: bannerHeight,
                              backgroundColor: bannerUrl
                                ? undefined
                                : user.accentColor,
                            }}
                          >
                            {bannerUrl && displayProfile && (
                              <ProfileBlockImage
                                uri={bannerUrl}
                                assetHash={displayProfile.banner}
                                style={{ width: "100%", height: "100%" }}
                                resizeMode="cover"
                                contentPosition={{
                                  top: `${headerBlock?.bannerFocusY ?? 50}%`,
                                }}
                              />
                            )}
                          </View>

                          <View
                            style={{
                              position: "absolute",
                              left: 16,
                              right: 16,
                              bottom: -avatarOverlap,
                              flexDirection: "row",
                              alignItems: "flex-end",
                              gap: 12,
                            }}
                          >
                            <Pressable
                              disabled={!avatarAction}
                              accessibilityRole={
                                avatarAction ? "button" : undefined
                              }
                              accessibilityLabel={
                                showAccountMenu
                                  ? t("customStatus.changeStatus")
                                  : avatarAction
                                    ? displayName
                                    : undefined
                              }
                              onPress={() => avatarAction?.()}
                            >
                              <UserAvatar
                                user={user}
                                member={viewMember}
                                size={profileMetrics.avatarSize}
                                badge
                                showInvisible={showAccountMenu}
                                cosmeticOverrides={cosmeticOverrides}
                              />
                            </Pressable>

                            {showAccountMenu && (
                              <View
                                style={{
                                  flex: 1,
                                  minWidth: 0,
                                  marginBottom: 4,
                                  flexDirection: "row",
                                  alignItems: "center",
                                  gap: 4,
                                  borderRadius: 10,
                                  backgroundColor: solidSurfaceColor(
                                    theme.colors.surface,
                                    theme.colors.neutral,
                                  ),
                                }}
                              >
                                <Pressable
                                  accessibilityRole="button"
                                  onPress={openCustomStatusPage}
                                  style={{
                                    flex: 1,
                                    minWidth: 0,
                                    paddingHorizontal: 12,
                                    paddingVertical: 10,
                                  }}
                                >
                                  {hasCustomStatus ? (
                                    <CustomStatusDisplay
                                      text={customStatusText}
                                      emoji={customStatusEmoji}
                                      truncate="double"
                                      emojiSize={16}
                                    />
                                  ) : (
                                    <Typography
                                      level="body-sm"
                                      textColor="muted"
                                      truncate="double"
                                    >
                                      {t("customStatus.setPlaceholder")}
                                    </Typography>
                                  )}
                                </Pressable>
                                {hasCustomStatus ? (
                                  <IconButton
                                    variant="plain"
                                    padding={8}
                                    accessibilityLabel={t(
                                      "customStatus.clearA11y",
                                    )}
                                    onPress={() =>
                                      app.gateway.clearCustomStatus()
                                    }
                                  >
                                    <TrashIcon
                                      size={16}
                                      color={theme.typography.colors.muted}
                                    />
                                  </IconButton>
                                ) : null}
                              </View>
                            )}
                          </View>
                        </View>

                        <Box style={{ paddingHorizontal: 16, gap: 12 }}>
                          <ProfileScrim>
                            <Box>
                              <Box
                                style={{
                                  flexDirection: "row",
                                  alignItems: "center",
                                  gap: 6,
                                  flexWrap: "wrap",
                                  minWidth: 0,
                                }}
                              >
                                <UserDisplayName
                                  userId={user.id}
                                  nameStyle={
                                    profileRestricted
                                      ? null
                                      : displayProfile?.displayNameStyle
                                  }
                                  level="title-md"
                                  truncate="single"
                                >
                                  {displayName}
                                </UserDisplayName>
                                <BotTag user={user} />
                                {shownPronouns && !profileRestricted ? (
                                  <>
                                    <Typography
                                      level="body-sm"
                                      textColor="muted"
                                    >
                                      ·
                                    </Typography>
                                    <Typography
                                      level="body-sm"
                                      textColor="muted"
                                      truncate="single"
                                    >
                                      {shownPronouns}
                                    </Typography>
                                  </>
                                ) : null}
                              </Box>
                              <Typography
                                level="body-sm"
                                truncate="single"
                                style={{ opacity: 0.7 }}
                              >
                                @{user.username}
                              </Typography>
                              {spaceView.space && !profileRestricted ? (
                                <ProfileViewSwitchLine
                                  space={spaceView.space}
                                  value={spaceView.view}
                                  onChange={spaceView.setView}
                                />
                              ) : null}
                              <UserBadges
                                flags={user.flags}
                                settings={
                                  displayProfile
                                    ? (displayProfile.badgeSettings ?? null)
                                    : user.badgeSettings
                                }
                              />
                              {!profileRestricted &&
                              !isSelf &&
                              hasCustomStatus ? (
                                <CustomStatusDisplay
                                  text={customStatusText}
                                  emoji={customStatusEmoji}
                                  level="body-sm"
                                  textColor="muted"
                                  truncate="double"
                                />
                              ) : null}
                            </Box>
                            {!profileRestricted && displayProfile?.bio ? (
                              <Box style={{ marginTop: 8 }}>
                                <ProfileMarkdownContent
                                  value={displayProfile.bio}
                                />
                              </Box>
                            ) : null}
                            {profileLoading ? (
                              <Box style={{ marginTop: 8 }}>
                                <Skeleton lines={2} />
                              </Box>
                            ) : null}
                          </ProfileScrim>

                          {member?.showsPendingRulesBadge ? (
                            <Box
                              flexDirection="row"
                              alignItems="center"
                              gap={1.5}
                            >
                              <ScrollIcon
                                size={16}
                                weight="fill"
                                color={theme.colors.warning}
                              />
                              <Typography level="body-xs" textColor="secondary">
                                {t("space:moderation.pendingRules")}
                              </Typography>
                            </Box>
                          ) : null}

                          {member && !hasWidget("roles") ? (
                            <UserRolesCard member={member} />
                          ) : null}

                          {!profileRestricted && !hasWidget("activity") && (
                            <>
                              {presence ? (
                                <UserPresenceCard
                                  presence={presence}
                                  isCompact
                                />
                              ) : null}
                              <RecentActivitiesSection
                                userId={user.id}
                                liveActivities={liveActivities}
                                isCompact
                              />
                            </>
                          )}

                          {!profileRestricted && !hasWidget("connections") ? (
                            <ProfileConnectionsRow userId={user.id} />
                          ) : null}

                          {isBot ? null : <Divider />}

                          {canAddBot ? (
                            <Button color="success" onPress={openAddPage}>
                              {t("space:addBot.add")}
                            </Button>
                          ) : null}

                          {!profileRestricted &&
                            !isBot &&
                            displayProfile &&
                            (profileWidgets.some(isVisitorVisibleWidget) ? (
                              <ProfileViewMemberContext.Provider
                                value={viewMember}
                              >
                                <View style={styles.widgetGrid}>
                                  <ProfileWidgetGrid
                                    blocks={profileWidgets}
                                    profile={displayProfile}
                                    user={user}
                                  />
                                </View>
                              </ProfileViewMemberContext.Provider>
                            ) : (
                              <ProfileWidgetsEmptyViewer
                                isSelf={isSelf}
                                onCustomize={onCustomizeWidgets}
                              />
                            ))}
                        </Box>
                        {cosmetics === "page" ? profileEffect : null}
                      </View>
                    </View>
                  </Animated.ScrollView>
                </WidgetViewportContext.Provider>

                {cosmetics === "sheet" ? profileEffect : null}
                {children}
              </View>
            </CosmeticProfileFrame>
          </CosmeticPressScope>
        </ScopedFont>
      </ScopedTheme>
    );
  },
);

const styles = StyleSheet.create({
  widgetGrid: {
    padding: 10,
  },
});
