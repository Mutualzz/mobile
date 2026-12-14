import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSpaceActionConfirm } from "@components/SpaceSettings/SpaceActionConfirmPage";
import {
  getVisibleSpaceSettingsCategories,
  type SpaceSettingsPage,
  type SpaceSettingsPageDef,
} from "@components/SpaceSettings/spaceSettingsPages";
import { SettingsIconTile } from "@components/UserSettings/SettingsIconTile";
import { useAppStore } from "@hooks/useStores";
import { useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import type { Href } from "expo-router";
import { observer } from "mobx-react-lite";
import { TrashIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

const ROW_ICON_SIZE = 20;

interface PageRowProps {
  page: SpaceSettingsPageDef;
  tiles: boolean;
  onNavigate: (page: SpaceSettingsPage) => void;
}

const SpaceSettingsPageRow = ({ page, tiles, onNavigate }: PageRowProps) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const { Icon, iconRotation } = page;

  if (tiles)
    return (
      <SheetRow
        label={t(page.titleKey)}
        start={<SettingsIconTile Icon={Icon} rotation={iconRotation} />}
        caret
        onPress={() => onNavigate(page.label)}
      />
    );

  return (
    <SheetRow
      label={t(page.titleKey)}
      icon={iconRotation ? undefined : Icon}
      end={
        iconRotation ? (
          <View style={{ transform: [{ rotate: `${iconRotation}deg` }] }}>
            <Icon
              size={ROW_ICON_SIZE}
              weight="fill"
              color={theme.typography.colors.primary}
            />
          </View>
        ) : undefined
      }
      onPress={() => onNavigate(page.label)}
    />
  );
};

interface Props {
  space: Space;
  tiles?: boolean;
  onNavigate: (page: SpaceSettingsPage) => void;
}

export const SpaceSettingsNavContent = observer(
  ({ space, tiles = false, onNavigate }: Props) => {
    const { t } = useTranslation("space");
    const app = useAppStore();
    const confirmSpaceAction = useSpaceActionConfirm();
    const me = space.members.me;
    const isOwner = space.ownerId === app.account?.id;
    const categories = me ? getVisibleSpaceSettingsCategories(me, isOwner) : [];

    return (
      <SheetSections>
        {categories.map((category) => (
          <SheetSection key={category.category} label={t(category.titleKey)}>
            {category.pages.map((page) => (
              <SpaceSettingsPageRow
                key={page.label}
                page={page}
                tiles={tiles}
                onNavigate={onNavigate}
              />
            ))}
          </SheetSection>
        ))}
        {isOwner ? (
          <SheetSection>
            <SheetRow
              label={t("actions.deleteSpace")}
              icon={tiles ? undefined : TrashIcon}
              start={
                tiles ? <SettingsIconTile Icon={TrashIcon} danger /> : undefined
              }
              danger
              onPress={() => confirmSpaceAction(space, "delete")}
            />
          </SheetSection>
        ) : null}
      </SheetSections>
    );
  },
);

export function spaceSettingsHref(
  spaceId: string,
  page: SpaceSettingsPage,
): Href {
  return `/(tabs)/spaces/${spaceId}/settings/${page}` as Href;
}

export function spaceChannelReorderHref(spaceId: string): Href {
  return `/(tabs)/spaces/${spaceId}/settings/channels` as Href;
}
