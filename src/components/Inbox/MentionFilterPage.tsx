import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useSheet } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import type { MentionFilters } from "./mentionFilters";

interface Props {
  filters: MentionFilters;
  onChange: (filters: MentionFilters) => void;
}

const MentionFilterPage = observer(
  ({ filters: initialFilters, onChange }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("common");
    const [filters, setFilters] = useState(initialFilters);
    const activeSpace = app.spaces.active;

    const update = (changes: Partial<MentionFilters>) => {
      const next = { ...filters, ...changes };
      setFilters(next);
      onChange(next);
    };

    return (
      <SheetPage>
        <SheetSection>
          <SheetRow
            label={t("notifications.filterEveryone")}
            selectionRole="checkbox"
            checked={filters.includeEveryone}
            onPress={() =>
              update({ includeEveryone: !filters.includeEveryone })
            }
          />
          <SheetRow
            label={t("notifications.filterRoles")}
            selectionRole="checkbox"
            checked={filters.includeRoles}
            onPress={() => update({ includeRoles: !filters.includeRoles })}
          />
          {activeSpace ? (
            <SheetRow
              label={t("notifications.filterThisSpace", {
                space: activeSpace.name,
              })}
              selectionRole="checkbox"
              checked={!filters.allSpaces}
              onPress={() => update({ allSpaces: !filters.allSpaces })}
            />
          ) : null}
        </SheetSection>
      </SheetPage>
    );
  },
);

export function useMentionFilterSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("common");

  return useCallback(
    (filters: MentionFilters, onChange: Props["onChange"]) =>
      show(<MentionFilterPage filters={filters} onChange={onChange} />, {
        key: "mention-filters",
        title: t("notifications.filterTitle"),
      }),
    [show, t],
  );
}
