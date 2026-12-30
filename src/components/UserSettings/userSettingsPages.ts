import type { Href } from "expo-router";
import {
  BellIcon,
  ChatTextIcon,
  CodeIcon,
  IdentificationCardIcon,
  LinkSimpleIcon,
  LockIcon,
  MicrophoneIcon,
  PaletteIcon,
  PersonIcon,
  ShieldIcon,
  SmileyIcon,
  SparkleIcon,
  SquaresFourIcon,
  UserGearIcon,
  type IconProps,
} from "phosphor-react-native";
import type { ComponentType } from "react";

export interface UserSettingsPageDef {
  id: string;
  titleKey: string;
  Icon: ComponentType<IconProps>;
  href: Href;
}

export interface UserSettingsCategoryDef {
  id: string;
  titleKey: string;
  pages: UserSettingsPageDef[];
}

export const userSettingsCategories: UserSettingsCategoryDef[] = [
  {
    id: "identity",
    titleKey: "nav.identity",
    pages: [
      {
        id: "profile",
        titleKey: "pages.profile",
        Icon: IdentificationCardIcon,
        href: "/settings/profile",
      },
      {
        id: "expressions",
        titleKey: "pages.expressions",
        Icon: SmileyIcon,
        href: "/settings/expressions",
      },
    ],
  },
  {
    id: "account",
    titleKey: "nav.account",
    pages: [
      {
        id: "account",
        titleKey: "pages.myAccount",
        Icon: UserGearIcon,
        href: "/settings/my-account",
      },
      {
        id: "security",
        titleKey: "nav.security",
        Icon: LockIcon,
        href: "/settings/security",
      },
      {
        id: "privacy",
        titleKey: "pages.privacy",
        Icon: ShieldIcon,
        href: "/settings/privacy",
      },
    ],
  },
  {
    id: "look-and-feel",
    titleKey: "nav.lookAndFeel",
    pages: [
      {
        id: "appearance",
        titleKey: "pages.appearance",
        Icon: PaletteIcon,
        href: "/settings/appearance",
      },
      {
        id: "accessibility",
        titleKey: "nav.accessibilityAndLanguage",
        Icon: PersonIcon,
        href: "/settings/accessibility",
      },
    ],
  },
  {
    id: "communication",
    titleKey: "nav.communication",
    pages: [
      {
        id: "messages",
        titleKey: "pages.messages",
        Icon: ChatTextIcon,
        href: "/settings/messages",
      },
      {
        id: "notifications",
        titleKey: "pages.notifications",
        Icon: BellIcon,
        href: "/settings/notifications",
      },
      {
        id: "voice",
        titleKey: "pages.voiceAndVideo",
        Icon: MicrophoneIcon,
        href: "/settings/voice_and_video",
      },
    ],
  },
  {
    id: "integrations",
    titleKey: "nav.integrations",
    pages: [
      {
        id: "connections",
        titleKey: "pages.connections",
        Icon: LinkSimpleIcon,
        href: "/settings/connections",
      },
      {
        id: "apps",
        titleKey: "pages.authorizedApps",
        Icon: SquaresFourIcon,
        href: "/settings/apps" as Href,
      },
      {
        id: "applications",
        titleKey: "developers.title",
        Icon: CodeIcon,
        href: "/settings/applications" as Href,
      },
    ],
  },
  {
    id: "about",
    titleKey: "about",
    pages: [
      {
        id: "whats-new",
        titleKey: "common:whatsNew.title",
        Icon: SparkleIcon,
        href: "/settings/whats-new" as Href,
      },
    ],
  },
];

export const userSettingsFooterLinks = [
  { labelKey: "privacyPolicy", url: "https://mutualzz.com/privacy" },
  { labelKey: "termsOfService", url: "https://mutualzz.com/tos" },
  { labelKey: "communityGuidelines", url: "https://mutualzz.com/guidelines" },
  { labelKey: "credits", url: "https://mutualzz.com/credits" },
  { labelKey: "disclaimer", url: "https://mutualzz.com/disclaimer" },
  { labelKey: "about", url: "https://mutualzz.com/about" },
] as const;
