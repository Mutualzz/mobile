import type { PermissionFlag } from "@mutualzz/bitfield";
import type { ComponentType } from "react";
import type { IconProps } from "phosphor-react-native";
import {
  CompassIcon,
  CubeIcon,
  GavelIcon,
  HandshakeIcon,
  InfoIcon,
  PaintBrushIcon,
  PaletteIcon,
  PaperPlaneTiltIcon,
  SmileyIcon,
  TreeStructureIcon,
} from "phosphor-react-native";

export type SpaceSettingsPage =
  | "overview"
  | "profile"
  | "partner"
  | "explore"
  | "theme"
  | "invites"
  | "roles"
  | "expressions"
  | "bans"
  | "minecraft-bridge";

export type SpaceSettingsCategory =
  | "space"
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
  ownerOnly?: boolean;
}

export interface SpaceSettingsCategoryDef {
  category: SpaceSettingsCategory;
  titleKey: string;
  pages: SpaceSettingsPageDef[];
}

interface SpaceSettingsMember {
  hasAnyPermission: (flags: PermissionFlag[]) => boolean;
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
      {
        label: "explore",
        titleKey: "nav.pages.explore",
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
    ],
  },
  {
    category: "moderation",
    titleKey: "nav.categories.moderation",
    pages: [
      {
        label: "bans",
        titleKey: "nav.pages.bans",
        Icon: GavelIcon,
        permissions: ["BanMembers"],
      },
    ],
  },
  {
    category: "integrations",
    titleKey: "nav.categories.integrations",
    pages: [
      {
        label: "minecraft-bridge",
        titleKey: "nav.pages.minecraftBridge",
        Icon: CubeIcon,
        permissions: ["ManageSpace"],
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
      page.ownerOnly ? isOwner : spaceMe.hasAnyPermission(page.permissions),
    );
    if (pages.length === 0) return [];
    return [{ ...category, pages }];
  });
}

export function canOpenSpaceSettings(spaceMe: SpaceSettingsMember) {
  return getVisibleSpaceSettingsCategories(spaceMe).length > 0;
}
