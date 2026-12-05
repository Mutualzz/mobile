import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { UserCircleIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

interface Props {
  selectedSpaceId: string | null;
  onSelect: (spaceId: string | null) => void;
}

export const ProfileSpacePickerPage = observer(
  ({ selectedSpaceId, onSelect }: Props) => {
    const app = useAppStore();
    const page = useSheetPage();
    const { t } = useTranslation("settings");
    const spaces = app.spaces.positioned;

    const choose = (spaceId: string | null) => {
      page.close();
      if (spaceId !== selectedSpaceId) onSelect(spaceId);
    };

    return (
      <SheetPage>
        <SheetSections>
          <SheetSection>
            <SheetRow
              label={t("profile.spaceProfile.mainProfile")}
              icon={UserCircleIcon}
              selectionRole="radio"
              checked={selectedSpaceId === null}
              onPress={() => choose(null)}
            />
          </SheetSection>
          {spaces.length > 0 ? (
            <SheetSection>
              {spaces.map((space) => (
                <SheetRow
                  key={space.id}
                  label={space.name}
                  start={<SpaceIcon space={space} size={28} />}
                  selectionRole="radio"
                  checked={selectedSpaceId === space.id}
                  onPress={() => choose(space.id)}
                />
              ))}
            </SheetSection>
          ) : null}
        </SheetSections>
      </SheetPage>
    );
  },
);
