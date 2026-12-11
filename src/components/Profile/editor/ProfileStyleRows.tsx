import { CosmeticsField } from "@components/CosmeticCreator/CosmeticsField";
import { ProfileBadgesPage } from "@components/Profile/editor/ProfileBadgesPage";
import {
  useProfileFontLabel,
  ProfileFontPickerPage,
} from "@components/Profile/editor/ProfileFontPickerPage";
import { ProfileMusicPage } from "@components/Profile/editor/ProfileMusicPage";
import { ProfileNameStylePage } from "@components/Profile/editor/ProfileNameStylePage";
import { ProfileThemePickerPage } from "@components/Profile/editor/ProfileThemePickerPage";
import { ProfileTypingEmojisPage } from "@components/Profile/editor/ProfileTypingEmojisPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { useSheet } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { getUserBadges } from "@mutualzz/bitfield";
import type {
  APIBadgeSettings,
  APIDisplayNameStyle,
  APIProfileTheme,
  APITypingEmojis,
  TypingEmojiAnimation,
} from "@mutualzz/types";
import {
  describeProfileMusicDraft,
  type ProfileMusicDraft,
} from "@utils/profileMusic";
import { observer } from "mobx-react-lite";
import {
  FireIcon,
  MedalIcon,
  MusicNotesIcon,
  PaletteIcon,
  SmileyIcon,
  TextAaIcon,
} from "phosphor-react-native";
import { useTranslation } from "react-i18next";

interface Props {
  theme: APIProfileTheme | null;
  onThemeChange: (theme: APIProfileTheme | null) => void;
  nameStyle: APIDisplayNameStyle | null;
  onNameStyleChange: (style: APIDisplayNameStyle | null) => void;
  typingEmojis: APITypingEmojis | null;
  typingEmojiAnimation: TypingEmojiAnimation | null;
  typingText: string | null;
  typingEmojiSpaceId: string | null;
  onTypingEmojisChange: (patch: {
    typingEmojis?: APITypingEmojis | null;
    typingEmojiAnimation?: TypingEmojiAnimation | null;
    typingText?: string | null;
  }) => void;
  pageFont: string | null;
  onPageFontChange: (font: string | null) => void;
  badgeSettings: APIBadgeSettings | null;
  onBadgeSettingsChange: (settings: APIBadgeSettings | null) => void;
  music: ProfileMusicDraft;
  onMusicChange: (music: ProfileMusicDraft) => void;
}

export const ProfileStyleRows = observer(
  ({
    theme,
    onThemeChange,
    nameStyle,
    onNameStyleChange,
    typingEmojis,
    typingEmojiAnimation,
    typingText,
    typingEmojiSpaceId,
    onTypingEmojisChange,
    pageFont,
    onPageFontChange,
    badgeSettings,
    onBadgeSettingsChange,
    music,
    onMusicChange,
  }: Props) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const { show } = useSheet();
    const account = app.account;
    const hasBadges =
      !!account && getUserBadges(account.flags.toBigInt(), null).length > 0;
    const musicLabel = describeProfileMusicDraft(music);
    const fontLabel = useProfileFontLabel(pageFont);

    const openTheme = () =>
      show(<ProfileThemePickerPage value={theme} onChange={onThemeChange} />, {
        key: "profile-theme-picker",
        title: t("profile.inspector.appearance.theme"),
      });

    const openNameStyle = () =>
      show(
        <ProfileNameStylePage value={nameStyle} onChange={onNameStyleChange} />,
        {
          key: "profile-name-style",
          title: t("profile.inspector.appearance.nameStyle"),
        },
      );

    const openTypingEmojis = () =>
      show(
        <ProfileTypingEmojisPage
          value={typingEmojis}
          animation={typingEmojiAnimation}
          text={typingText}
          spaceId={typingEmojiSpaceId}
          onChange={onTypingEmojisChange}
        />,
        {
          key: "profile-typing-emojis",
          title: t("profile.inspector.appearance.typingEmojis"),
        },
      );

    const openPageFont = () =>
      show(
        <ProfileFontPickerPage
          value={pageFont}
          description={t("profile.inspector.pageFontDescription")}
          onChange={onPageFontChange}
        />,
        {
          key: "profile-page-font",
          title: t("profile.editor.pageFont"),
          size: "tall",
        },
      );

    const openBadges = () => {
      if (!account) return;
      show(
        <ProfileBadgesPage
          flags={account.flags}
          value={badgeSettings}
          onChange={onBadgeSettingsChange}
        />,
        {
          key: "profile-badges",
          title: t("profile.inspector.appearance.badges.title"),
        },
      );
    };

    const openMusic = () =>
      show(<ProfileMusicPage value={music} onChange={onMusicChange} />, {
        key: "profile-music",
        title: t("profile.inspector.assetLabels.profileMusic"),
      });

    return (
      <>
        <SettingsSection title={t("profile.inspector.pageTabs.style")}>
          <SheetRow
            label={t("profile.inspector.appearance.theme")}
            description={
              theme?.name ?? t("profile.inspector.appearance.noTheme")
            }
            icon={PaletteIcon}
            caret
            onPress={openTheme}
          />
          <SheetRow
            label={t("profile.inspector.appearance.nameStyle")}
            icon={FireIcon}
            caret
            onPress={openNameStyle}
          />
          <SheetRow
            label={t("profile.inspector.appearance.typingEmojis")}
            description={t("profile.inspector.appearance.typingEmojisHint")}
            icon={SmileyIcon}
            caret
            onPress={openTypingEmojis}
          />
          <SheetRow
            label={t("profile.editor.pageFont")}
            description={fontLabel}
            icon={TextAaIcon}
            caret
            onPress={openPageFont}
          />
        </SettingsSection>

        <SettingsSection
          title={t("profile.inspector.appearance.cosmetics")}
          description={t("profile.inspector.appearance.cosmeticsHint")}
        >
          <CosmeticsField spaceId={typingEmojiSpaceId} />
        </SettingsSection>

        {hasBadges ? (
          <SettingsSection
            title={t("profile.inspector.appearance.badges.title")}
          >
            <SheetRow
              label={t("profile.inspector.appearance.badges.title")}
              description={t("profile.inspector.appearance.badges.hintMobile")}
              icon={MedalIcon}
              caret
              onPress={openBadges}
            />
          </SettingsSection>
        ) : null}

        <SettingsSection title={t("profile.inspector.pageTabs.music")}>
          <SheetRow
            label={t("profile.inspector.assetLabels.profileMusic")}
            description={musicLabel ?? t("profile.inspector.profileMusicHint")}
            icon={MusicNotesIcon}
            caret
            onPress={openMusic}
          />
        </SettingsSection>
      </>
    );
  },
);
