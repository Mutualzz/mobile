import type { PermissionFlag } from "@mutualzz/bitfield";
import type { ComponentType } from "react";
import type { IconProps } from "phosphor-react-native";
import {
  ChartLineIcon,
  ClipboardTextIcon,
  CompassIcon,
  CubeIcon,
  GavelIcon,
  HandshakeIcon,
  InfoIcon,
  PaintBrushIcon,
  PaletteIcon,
  PaperPlaneTiltIcon,
  PlugsConnectedIcon,
  RobotIcon,
  ShieldCheckIcon,
  SignpostIcon,
  SmileyIcon,
  TreeStructureIcon,
  UsersThreeIcon,
} from "phosphor-react-native";

export type SpaceSettingsPage =
  | "overview"
  | "profile"
  | "partner"
  | "community"
  | "explore"
  | "theme"
  | "invites"
  | "roles"
  | "onboarding"
  | "expressions"
  | "safety"
  | "automod"
  | "bans"
  | "audit-log"
  | "insights"
  | "bots"
  | "minecraft-bridge";

export type SpaceSettingsCategory =
  | "space"
  | "community"
  | "content"
  | "people"
  | "moderation"
  | "integrations";

export interface SpaceSettingsPageDef {
  label: SpaceSettingsPage;
  titleKey: string;
  Icon: ComponentType<IconProps>;
  iconRotation?: number;
  permissions: PermissionFlag[];
  requireAll?: boolean;
  ownerOnly?: boolean;
}

export interface SpaceSettingsCategoryDef {
  category: SpaceSettingsCategory;
  titleKey: string;
  pages: SpaceSettingsPageDef[];
}

interface SpaceSettingsMember {
  hasAnyPermission: (flags: PermissionFlag[]) => boolean;
  hasAllPermissions: (flags: PermissionFlag[]) => boolean;
}

export const spaceSettingsCategories: SpaceSettingsCategoryDef[] = [
  {
    category: "space",
    titleKey: "nav.categories.space",
    pages: [
      {
        label: "overview",
        titleKey: "nav.pages.overview",
        Icon: InfoIcon,
        permissions: ["ManageSpace"],
      },
      {
        label: "profile",
        titleKey: "nav.pages.profile",
        Icon: PaintBrushIcon,
        permissions: ["ManageSpace"],
      },
      {
        label: "theme",
        titleKey: "nav.pages.theme",
        Icon: PaletteIcon,
        permissions: ["ManageSpace"],
      },
      {
        label: "partner",
        titleKey: "nav.pages.partner",
        Icon: HandshakeIcon,
        permissions: [],
        ownerOnly: true,
      },
    ],
  },
  {
    category: "community",
    titleKey: "nav.categories.community",
    pages: [
      {
        label: "community",
        titleKey: "nav.pages.communityOverview",
        Icon: UsersThreeIcon,
        permissions: ["ManageSpace"],
      },
      {
        label: "explore",
        titleKey: "nav.pages.discovery",
        Icon: CompassIcon,
        permissions: [],
        ownerOnly: true,
      },
    ],
  },
  {
    category: "content",
    titleKey: "nav.categories.content",
    pages: [
      {
        label: "expressions",
        titleKey: "nav.pages.expressions",
        Icon: SmileyIcon,
        permissions: ["ManageExpressions", "CreateExpressions"],
      },
    ],
  },
  {
    category: "people",
    titleKey: "nav.categories.people",
    pages: [
      {
        label: "roles",
        titleKey: "nav.pages.roles",
        Icon: TreeStructureIcon,
        iconRotation: 90,
        permissions: ["ManageRoles"],
      },
      {
        label: "invites",
        titleKey: "nav.pages.invites",
        Icon: PaperPlaneTiltIcon,
        permissions: ["ManageSpace"],
      },
      {
        label: "onboarding",
        titleKey: "nav.pages.onboarding",
        Icon: SignpostIcon,
        permissions: ["ManageSpace", "ManageRoles"],
        requireAll: true,
      },
    ],
  },
  {
    category: "moderation",
    titleKey: "nav.categories.moderation",
    pages: [
      {
        label: "safety",
        titleKey: "nav.pages.safety",
        Icon: ShieldCheckIcon,
        permissions: ["ManageSpace"],
      },
      {
        label: "automod",
        titleKey: "nav.pages.automod",
        Icon: RobotIcon,
        permissions: ["ManageSpace"],
      },
      {
        label: "bans",
        titleKey: "nav.pages.bans",
        Icon: GavelIcon,
        permissions: ["BanMembers"],
      },
      {
        label: "audit-log",
        titleKey: "nav.pages.auditLog",
        Icon: ClipboardTextIcon,
        permissions: ["ViewAuditLog"],
      },
      {
        label: "insights",
        titleKey: "nav.pages.insights",
        Icon: ChartLineIcon,
        permissions: ["ViewSpaceInsights"],
      },
    ],
  },
  {
    category: "integrations",
    titleKey: "nav.categories.integrations",
    pages: [
      {
        label: "bots",
        titleKey: "nav.pages.bots",
        Icon: PlugsConnectedIcon,
        permissions: ["ManageSpace"],
      },
      {
        label: "minecraft-bridge",
        titleKey: "nav.pages.minecraftBridge",
        Icon: CubeIcon,
        permissions: [
          "ManageSpace",
          "ManageMinecraftBridge",
          "BanMinecraftPlayers",
        ],
      },
    ],
  },
];

export function getVisibleSpaceSettingsCategories(
  spaceMe: SpaceSettingsMember,
  isOwner = false,
): SpaceSettingsCategoryDef[] {
  return spaceSettingsCategories.flatMap((category) => {
    const pages = category.pages.filter((page) =>
      page.ownerOnly
        ? isOwner
        : page.requireAll
          ? spaceMe.hasAllPermissions(page.permissions)
          : spaceMe.hasAnyPermission(page.permissions),
    );
    if (pages.length === 0) return [];
    return [{ ...category, pages }];
  });
}

export function canOpenSpaceSettings(spaceMe: SpaceSettingsMember) {
  return getVisibleSpaceSettingsCategories(spaceMe).length > 0;
}
