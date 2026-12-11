import { CosmeticNameplate } from "@components/Cosmetics/CosmeticNameplate";
import {
  decorationGlowPadding,
  decorationPadding,
} from "@components/Cosmetics/cosmeticDraw";
import { Paper } from "@components/Paper";
import { UserProfileBody } from "@components/Profile/UserProfileBody";
import { useUserProfileView } from "@components/Profile/useUserProfileView";
import { UserAvatar } from "@components/User/UserAvatar";
import { useUserRowStyle } from "@components/userRowStyle";
import { useAppStore } from "@hooks/useStores";
import type { APICosmeticSpec, CosmeticKind } from "@mutualzz/types";
import { Box, Paper as PlainPaper, Typography } from "@mutualzz/ui-native";
import type { AccountStore } from "@stores/Account.store";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

const PREVIEW_SIZES = [24, 32, 40, 56];
const PROFILE_PREVIEW_HEIGHT = 520;
const FALLBACK_MEMBER_NAME_COLOR = "#99aab5";

const PreviewSection = ({
  label,
  card = true,
  children,
}: {
  label: string;
  card?: boolean;
  children: ReactNode;
}) => (
  <Box gap={0.75}>
    <Box px={0.5}>
      <Typography
        level="body-xs"
        weight={600}
        textColor="muted"
        accessibilityRole="header"
        style={{ textTransform: "uppercase" }}
      >
        {label}
      </Typography>
    </Box>
    {card ? (
      <Paper style={{ borderRadius: 12 }}>
        <Box p={2}>{children}</Box>
      </Paper>
    ) : (
      children
    )}
  </Box>
);

const DecorationSlot = ({
  spec,
  size,
  children,
}: {
  spec: APICosmeticSpec;
  size: number;
  children: ReactNode;
}) => {
  const reach = Math.max(
    decorationPadding(spec, size),
    decorationGlowPadding(spec, size),
  );

  return (
    <View
      style={{
        width: size + reach * 2,
        height: size + reach * 2,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {children}
    </View>
  );
};

const NameplatePreviewRow = ({
  spec,
  children,
}: {
  spec: APICosmeticSpec | null;
  children: ReactNode;
}) => {
  const rowStyle = useUserRowStyle();
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
    >
      <PlainPaper variant="plain" style={rowStyle}>
        <CosmeticNameplate
          pressed={pressed}
          radius={Number(rowStyle.borderRadius ?? 0)}
          specOverride={spec}
        />
        {children}
      </PlainPaper>
    </Pressable>
  );
};

const ProfilePreview = observer(
  ({
    account,
    member,
    overrides,
  }: {
    account: AccountStore;
    member: SpaceMember | undefined;
    overrides: Partial<Record<CosmeticKind, APICosmeticSpec | null>>;
  }) => {
    const app = useAppStore();
    const view = useUserProfileView(account, app.cosmeticCreator.spaceId);

    return (
      <View pointerEvents="none" style={{ height: PROFILE_PREVIEW_HEIGHT }}>
        <UserProfileBody
          user={account}
          member={member}
          view={view}
          onCustomizeWidgets={() => undefined}
          cosmetics="sheet"
          cosmeticOverrides={overrides}
        />
      </View>
    );
  },
);

export const CosmeticCreatorPreview = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const creator = app.cosmeticCreator;
  const rowStyle = useUserRowStyle();
  const spec = creator.previewSpec;
  const kind = creator.values.kind;
  const libraryPreview = creator.showingLibraryPreview
    ? creator.libraryPreview
    : null;
  const libraryAuthor =
    libraryPreview?.author?.globalName ?? libraryPreview?.author?.username;
  const account = app.account;
  const accountUser = account ? app.users.get(account.id) : null;
  const space = creator.spaceId ? app.spaces.get(creator.spaceId) : undefined;
  const member = account ? space?.members.get(account.id) : undefined;

  if (!account) return null;

  const name = member?.displayName ?? account.displayName;
  const memberNameColor = String(
    member?.highestRole?.color ?? FALLBACK_MEMBER_NAME_COLOR,
  );
  const time = dayjs().hour(12).minute(30).calendar();

  const memberRow = (decoration: boolean) => (
    <>
      <UserAvatar
        user={accountUser ?? account}
        member={member}
        size={36}
        badge
        cosmeticOverrides={decoration ? { decoration: spec } : undefined}
      />
      <Typography
        level="body-sm"
        weight={600}
        numberOfLines={1}
        style={{ flex: 1, minWidth: 0, color: memberNameColor }}
      >
        {name}
      </Typography>
    </>
  );

  return (
    <Box gap={3}>
      {libraryPreview ? (
        <Typography level="body-sm" textColor="muted">
          {libraryAuthor
            ? t("cosmeticCreator.library.previewingBy", {
                name: libraryPreview.name,
                author: libraryAuthor,
              })
            : t("cosmeticCreator.library.previewing", {
                name: libraryPreview.name,
              })}
        </Typography>
      ) : null}

      {kind === "nameplate" ? (
        <>
          <Typography level="body-sm" textColor="muted">
            {t("cosmeticCreator.previewPlaces.pressHint")}
          </Typography>
          <PreviewSection label={t("cosmeticCreator.previewPlaces.memberList")}>
            <NameplatePreviewRow spec={spec}>
              {memberRow(false)}
            </NameplatePreviewRow>
          </PreviewSection>
          <PreviewSection label={t("cosmeticCreator.previewPlaces.dmList")}>
            <NameplatePreviewRow spec={spec}>
              <UserAvatar user={accountUser ?? account} size={40} badge />
              <Typography
                level="body-sm"
                weight={600}
                textColor="secondary"
                numberOfLines={1}
                style={{ flex: 1, minWidth: 0 }}
              >
                {name}
              </Typography>
            </NameplatePreviewRow>
          </PreviewSection>
        </>
      ) : kind === "decoration" ? (
        <>
          <PreviewSection label={t("cosmeticCreator.previewPlaces.chat")}>
            <Box flexDirection="row" alignItems="center" gap={1.5}>
              <DecorationSlot spec={spec} size={40}>
                <UserAvatar
                  user={accountUser ?? account}
                  member={member}
                  size={40}
                  cosmeticOverrides={{ decoration: spec }}
                />
              </DecorationSlot>
              <Box flex={1} minWidth={0} gap={0.25}>
                <Box flexDirection="row" alignItems="baseline" gap={1}>
                  <Typography level="body-sm" weight={700} numberOfLines={1}>
                    {name}
                  </Typography>
                  <Typography level="body-xs" textColor="muted">
                    {time}
                  </Typography>
                </Box>
                <Typography level="body-sm">
                  {t(`cosmeticCreator.kindText.${kind}.message`)}
                </Typography>
              </Box>
            </Box>
          </PreviewSection>
          <PreviewSection label={t("cosmeticCreator.previewPlaces.memberList")}>
            <PlainPaper variant="plain" style={rowStyle}>
              {memberRow(true)}
            </PlainPaper>
          </PreviewSection>
          <PreviewSection label={t("cosmeticCreator.previewPlaces.sizes")}>
            <Box
              flexDirection="row"
              flexWrap="wrap"
              alignItems="flex-end"
              justifyContent="space-around"
              gap={2}
            >
              {PREVIEW_SIZES.map((size) => (
                <Box key={size} alignItems="center" gap={1}>
                  <DecorationSlot spec={spec} size={size}>
                    <UserAvatar
                      user={accountUser ?? account}
                      size={size}
                      cosmeticOverrides={{ decoration: spec }}
                    />
                  </DecorationSlot>
                  <Typography level="body-xs" textColor="muted">
                    {size} px
                  </Typography>
                </Box>
              ))}
            </Box>
          </PreviewSection>
          <PreviewSection
            label={t("cosmeticCreator.previewPlaces.profile")}
            card={false}
          >
            <ProfilePreview
              account={account}
              member={member}
              overrides={{ decoration: spec }}
            />
          </PreviewSection>
        </>
      ) : (
        <>
          <PreviewSection
            label={t("cosmeticCreator.previewPlaces.profile")}
            card={false}
          >
            <ProfilePreview
              account={account}
              member={member}
              overrides={
                kind === "profileFrame"
                  ? { profileFrame: spec }
                  : { profileEffect: spec }
              }
            />
          </PreviewSection>
          {kind === "profileEffect" && !spec.layers.length ? (
            <Typography level="body-sm" textColor="muted">
              {t("cosmeticCreator.previewPlaces.addEffectImage")}
            </Typography>
          ) : null}
        </>
      )}
    </Box>
  );
});
