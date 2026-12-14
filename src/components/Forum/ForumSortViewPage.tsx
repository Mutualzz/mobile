import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSheet } from "@hooks/useSheet";
import { ForumLayout, ForumSortOrder } from "@mutualzz/types";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  sortOrder: ForumSortOrder;
  layout: ForumLayout;
  onSortOrderChange: (sortOrder: ForumSortOrder) => void;
  onLayoutChange: (layout: ForumLayout) => void;
}

const ForumSortViewPage = ({
  sortOrder: initialSortOrder,
  layout: initialLayout,
  onSortOrderChange,
  onLayoutChange,
}: Props) => {
  const { t } = useTranslation("chat");
  const [sortOrder, setSortOrder] = useState(initialSortOrder);
  const [layout, setLayout] = useState(initialLayout);

  const pickSort = (value: ForumSortOrder) => {
    setSortOrder(value);
    onSortOrderChange(value);
  };

  const pickLayout = (value: ForumLayout) => {
    setLayout(value);
    onLayoutChange(value);
  };

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection label={t("forum.sortBy")}>
          <SheetRow
            label={t("forum.sortLatestActivity")}
            selectionRole="radio"
            checked={sortOrder === ForumSortOrder.LatestActivity}
            onPress={() => pickSort(ForumSortOrder.LatestActivity)}
          />
          <SheetRow
            label={t("forum.sortCreationDate")}
            selectionRole="radio"
            checked={sortOrder === ForumSortOrder.CreationDate}
            onPress={() => pickSort(ForumSortOrder.CreationDate)}
          />
        </SheetSection>
        <SheetSection label={t("forum.viewAs")}>
          <SheetRow
            label={t("forum.layoutList")}
            selectionRole="radio"
            checked={layout === ForumLayout.List}
            onPress={() => pickLayout(ForumLayout.List)}
          />
          <SheetRow
            label={t("forum.layoutGallery")}
            selectionRole="radio"
            checked={layout === ForumLayout.Gallery}
            onPress={() => pickLayout(ForumLayout.Gallery)}
          />
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

export function useForumSortViewSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("chat");

  return useCallback(
    (props: Props) =>
      show(<ForumSortViewPage {...props} />, {
        key: "forum-sort-view",
        title: t("forum.sortAndView"),
      }),
    [show, t],
  );
}
