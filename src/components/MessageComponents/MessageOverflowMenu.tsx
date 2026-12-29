import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  type APIOverflowItem,
  type APIOverflowMenu,
  OverflowItemStyle,
} from "@mutualzz/types";
import { Button, useTheme } from "@mutualzz/ui-native";
import { openExternalLink } from "@utils/openExternalLink";
import { ArrowSquareOutIcon, DotsThreeIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { ComponentEmoji } from "./ComponentEmoji";

interface PageProps {
  menu: APIOverflowMenu;
  onPress: (customId: string) => void;
}

const OverflowMenuPage = ({ menu, onPress }: PageProps) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const page = useSheetPage();

  const pickItem = async (item: APIOverflowItem) => {
    if (item.style !== OverflowItemStyle.Link) {
      void page.close();
      onPress(item.customId);
      return;
    }
    await page.close();
    await openExternalLink(app, item.url);
  };

  return (
    <SheetPage>
      <SheetSections>
        {menu.groups.map((group, groupIndex) => (
          <SheetSection key={groupIndex} label={group.label}>
            {group.items.map((item, index) => (
              <SheetRow
                key={index}
                label={item.label}
                description={item.description}
                start={item.emoji && <ComponentEmoji emoji={item.emoji} />}
                end={
                  item.style === OverflowItemStyle.Link ? (
                    <ArrowSquareOutIcon
                      size={20}
                      color={theme.typography.colors.muted}
                    />
                  ) : undefined
                }
                danger={item.style === OverflowItemStyle.Danger}
                disabled={item.disabled}
                onPress={() => void pickItem(item)}
              />
            ))}
          </SheetSection>
        ))}
      </SheetSections>
    </SheetPage>
  );
};

interface Props extends PageProps {
  isBusy: boolean;
  pendingId: string | null;
}

export const MessageOverflowMenu = ({
  menu,
  isBusy,
  pendingId,
  onPress,
}: Props) => {
  const { t } = useTranslation("chat");
  const { theme } = useTheme();
  const page = useSheetPage();
  const isPending = menu.groups.some(({ items }) =>
    items.some((item) => "customId" in item && item.customId === pendingId),
  );

  const openMenu = () =>
    page.push(<OverflowMenuPage menu={menu} onPress={onPress} />, {
      key: "bot-overflow-menu",
      title: t("components.moreActions"),
      size: "fit",
    });

  return (
    <Button
      size="sm"
      color="neutral"
      accessibilityLabel={t("components.moreActions")}
      loading={isPending}
      disabled={isBusy}
      onPress={openMenu}
    >
      <DotsThreeIcon
        weight="bold"
        size={18}
        color={theme.typography.colors.primary}
      />
    </Button>
  );
};
