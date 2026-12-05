import { SheetPage } from "@components/Sheet/SheetPage";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import type { SpaceSettingsPage } from "@components/SpaceSettings/spaceSettingsPages";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSheetPage } from "@hooks/useSheet";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  spaceSettingsHref,
  SpaceSettingsNavContent,
} from "./SpaceSettingsNavContent";

const ENTITY_ICON_SIZE = 32;

export const SpaceSettingsMenuPage = observer(({ space }: { space: Space }) => {
  const page = useSheetPage();
  const { navigate } = useAppNavigation();

  const openPage = async (settingsPage: SpaceSettingsPage) => {
    await page.close();
    navigate(spaceSettingsHref(space.id, settingsPage));
  };

  return (
    <SheetPage>
      <SpaceSettingsNavContent
        space={space}
        onNavigate={(settingsPage) => void openPage(settingsPage)}
      />
    </SheetPage>
  );
});

export function useSpaceSettingsMenu() {
  const { push } = useSheetPage();
  const { t } = useTranslation("space");

  return useCallback(
    (space: Space) => {
      push(<SpaceSettingsMenuPage space={space} />, {
        key: `space-settings-${space.id}`,
        header: "entity",
        entity: {
          avatar: <SpaceIcon space={space} size={ENTITY_ICON_SIZE} />,
          name: space.name,
          detail: t("chrome.spaceSettings"),
        },
      });
    },
    [push, t],
  );
}
