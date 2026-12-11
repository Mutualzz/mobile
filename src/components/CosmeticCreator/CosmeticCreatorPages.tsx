import { Button } from "@components/Button";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useConfirmDelete } from "@hooks/useConfirmDelete";
import { useReport } from "@hooks/useReport";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { COSMETIC_TEMPLATES } from "@mutualzz/client";
import type { APICosmetic, APICosmeticSpec } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import {
  type CosmeticCreatorPage,
  createDefaultSpec,
} from "@stores/CosmeticCreator.store";
import { observer } from "mobx-react-lite";
import {
  BookmarkSimpleIcon,
  CheckCircleIcon,
  CopyIcon,
  FlagIcon,
  GlobeIcon,
  GlobeXIcon,
  ProhibitIcon,
  TrashIcon,
  UserCircleIcon,
  XCircleIcon,
  PlusCircleIcon,
} from "phosphor-react-native";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CosmeticCreatorLayersPage } from "./CosmeticCreatorLayers";
import { CosmeticCreatorPreview } from "./CosmeticCreatorPreview";
import { CosmeticRow, type CosmeticRowAction } from "./CosmeticRow";
import { useCosmeticCreatorGuards } from "./useCosmeticCreatorGuards";
import {
  type CosmeticLibrarySort,
  type EquipValue,
  useCosmeticActions,
  useCosmeticLibrary,
  useEquippedState,
  useMyCosmetics,
} from "./useCosmetics";

const EMPTY_SPEC: APICosmeticSpec = { layers: [] };
const LIBRARY_SORTS: CosmeticLibrarySort[] = ["popular", "new"];
const LIBRARY_SEARCH_DEBOUNCE_MS = 400;

const PageBody = ({ children }: { children: ReactNode }) => (
  <SheetPage>
    <Box pb={1}>
      <SheetSections>{children}</SheetSections>
    </Box>
  </SheetPage>
);

const useOpenDetails = () => {
  const { t } = useTranslation("settings");
  const page = useSheetPage();

  return useCallback(
    () =>
      page.replace(<CosmeticCreatorDetailsPage />, {
        key: "cosmetic-creator-details",
        title: t("cosmeticCreator.pages.details"),
      }),
    [page, t],
  );
};

const CosmeticCreatorYoursPage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const page = useSheetPage();
  const confirmDelete = useConfirmDelete();
  const { guard, run } = useCosmeticCreatorGuards();
  const creator = app.cosmeticCreator;
  const { data } = useMyCosmetics();
  const actions = useCosmeticActions();
  const kind = creator.values.kind;
  const equipped = useEquippedState(kind, creator.spaceId);

  const ownCosmetics = (data?.cosmetics ?? []).filter(
    (cosmetic) => cosmetic.kind === kind,
  );
  const savedCosmetics = (data?.saved ?? []).filter(
    (cosmetic) => cosmetic.kind === kind,
  );
  const wearing =
    [...ownCosmetics, ...savedCosmetics].find(
      (cosmetic) => cosmetic.id === equipped.effectiveId,
    ) ?? null;
  const spaceName = creator.spaceId
    ? app.spaces.get(creator.spaceId)?.name
    : null;
  const unequipValue: EquipValue = creator.spaceId ? "main" : null;

  const equip = (value: EquipValue) =>
    run(() => actions.equip(kind, value, creator.spaceId));

  const loadOwn = (cosmetic: APICosmetic) =>
    guard(() => creator.load(cosmetic));

  const deleteCosmetic = (cosmetic: APICosmetic) =>
    confirmDelete({
      title: t("cosmeticCreator.delete.title"),
      description: t("cosmeticCreator.delete.description", {
        name: cosmetic.name,
      }),
      onConfirm: () =>
        run(async () => {
          await actions.remove(cosmetic.id);
          if (creator.values.id === cosmetic.id) creator.startNew(kind);
        }),
    });

  const equipAction = (cosmetic: APICosmetic): CosmeticRowAction => {
    const isEquipped = cosmetic.id === equipped.effectiveId;
    return {
      key: "equip",
      label: isEquipped
        ? t("cosmeticCreator.actions.unequip")
        : t("cosmeticCreator.actions.equip"),
      icon: isEquipped ? XCircleIcon : CheckCircleIcon,
      disabled: cosmetic.status === "removed",
      onPress: () => void equip(isEquipped ? unequipValue : cosmetic.id),
    };
  };

  const ownActions = (cosmetic: APICosmetic): CosmeticRowAction[] => {
    const isPublic = cosmetic.visibility === "public";
    return [
      equipAction(cosmetic),
      {
        key: "publish",
        label: isPublic
          ? t("cosmeticCreator.actions.unpublish")
          : t("cosmeticCreator.actions.publish"),
        icon: isPublic ? GlobeXIcon : GlobeIcon,
        disabled: cosmetic.status === "removed",
        onPress: () =>
          void run(() =>
            isPublic
              ? actions.unpublish(cosmetic.id)
              : actions.publish(cosmetic.id),
          ),
      },
      {
        key: "delete",
        label: t("cosmeticCreator.actions.delete"),
        icon: TrashIcon,
        danger: true,
        onPress: () => void deleteCosmetic(cosmetic),
      },
    ];
  };

  const savedActions = (cosmetic: APICosmetic): CosmeticRowAction[] => [
    equipAction(cosmetic),
    {
      key: "unsave",
      label: t("cosmeticCreator.actions.unsave"),
      icon: BookmarkSimpleIcon,
      iconWeight: "fill",
      onPress: () => void run(() => actions.unsave(cosmetic.id)),
    },
  ];

  const ownDetail = (cosmetic: APICosmetic) => {
    const visibility =
      cosmetic.status === "removed"
        ? t("cosmeticCreator.yours.removed")
        : cosmetic.visibility === "public"
          ? t("cosmeticCreator.yours.public")
          : t("cosmeticCreator.yours.private");
    return cosmetic.id === equipped.effectiveId
      ? `${t("cosmeticCreator.yours.equipped")} · ${visibility}`
      : visibility;
  };

  const wearingDetail = (cosmetic: APICosmetic) =>
    cosmetic.authorId === app.account?.id
      ? t("cosmeticCreator.library.yours")
      : (cosmetic.author?.globalName ?? cosmetic.author?.username);

  const wearingActions: CosmeticRowAction[] = creator.spaceId
    ? [
        ...(!equipped.usingMain
          ? [
              {
                key: "useMain",
                label: t("cosmeticCreator.actions.useMain"),
                icon: UserCircleIcon,
                alwaysVisible: true,
                onPress: () => void equip("main"),
              },
            ]
          : []),
        ...(!equipped.noneHere
          ? [
              {
                key: "noneHere",
                label: t("cosmeticCreator.actions.noneHere"),
                icon: ProhibitIcon,
                alwaysVisible: true,
                onPress: () => void equip(null),
              },
            ]
          : []),
      ]
    : equipped.effectiveId
      ? [
          {
            key: "unequip",
            label: t("cosmeticCreator.actions.unequip"),
            icon: XCircleIcon,
            alwaysVisible: true,
            onPress: () => void equip(null),
          },
        ]
      : [];

  const savedDetail = (cosmetic: APICosmetic) => {
    const author = cosmetic.author?.globalName ?? cosmetic.author?.username;
    if (cosmetic.id !== equipped.effectiveId) return author;
    return author
      ? `${t("cosmeticCreator.yours.equipped")} · ${author}`
      : t("cosmeticCreator.yours.equipped");
  };

  const openNew = () =>
    page.replace(<CosmeticCreatorNewPage />, {
      key: "cosmetic-creator-new",
      title: t("cosmeticCreator.pages.new"),
    });

  return (
    <PageBody>
      <SheetSection
        label={
          spaceName
            ? t("cosmeticCreator.yours.wearingSpace", { space: spaceName })
            : t("cosmeticCreator.yours.wearingMain")
        }
      >
        <CosmeticRow
          grouped
          kind={kind}
          name={
            wearing
              ? wearing.name
              : equipped.noneHere
                ? t(`cosmeticCreator.kindText.${kind}.noneHere`)
                : t("cosmeticCreator.yours.nothing")
          }
          detail={wearing ? wearingDetail(wearing) : undefined}
          spec={wearing?.spec ?? EMPTY_SPEC}
          selected={false}
          onSelect={
            wearing && wearing.authorId === app.account?.id
              ? () => void loadOwn(wearing)
              : undefined
          }
        />
        {wearingActions.map((action) => (
          <SheetRow
            key={action.key}
            label={action.label}
            icon={action.icon}
            iconWeight={action.iconWeight}
            onPress={action.onPress}
          />
        ))}
      </SheetSection>

      {ownCosmetics.length ? (
        <SheetSection label={t(`cosmeticCreator.kindText.${kind}.mine`)}>
          {ownCosmetics.map((cosmetic) => (
            <CosmeticRow
              key={cosmetic.id}
              grouped
              kind={kind}
              name={cosmetic.name}
              detail={ownDetail(cosmetic)}
              spec={cosmetic.spec}
              selected={creator.values.id === cosmetic.id}
              actions={ownActions(cosmetic)}
              onSelect={() => void loadOwn(cosmetic)}
            />
          ))}
        </SheetSection>
      ) : (
        <SheetSection label={t(`cosmeticCreator.kindText.${kind}.mine`)}>
          <SheetRow
            label={t(`cosmeticCreator.kindText.${kind}.new`)}
            description={t(`cosmeticCreator.kindText.${kind}.empty`)}
            icon={PlusCircleIcon}
            caret
            onPress={openNew}
          />
        </SheetSection>
      )}

      <SheetSection label={t(`cosmeticCreator.kindText.${kind}.saved`)}>
        {savedCosmetics.map((cosmetic) => (
          <CosmeticRow
            key={cosmetic.id}
            grouped
            kind={kind}
            name={cosmetic.name}
            detail={savedDetail(cosmetic)}
            spec={cosmetic.spec}
            selected={false}
            actions={savedActions(cosmetic)}
            onSelect={() =>
              void equip(
                cosmetic.id === equipped.effectiveId
                  ? unequipValue
                  : cosmetic.id,
              )
            }
          />
        ))}
      </SheetSection>
    </PageBody>
  );
});

const CosmeticCreatorNewPage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { guard } = useCosmeticCreatorGuards();
  const openDetails = useOpenDetails();
  const creator = app.cosmeticCreator;
  const kind = creator.values.kind;
  const templates = COSMETIC_TEMPLATES.filter(
    (template) => template.kind === kind,
  );

  const start = (template?: { name: string; spec: APICosmeticSpec }) =>
    void guard(() => {
      creator.startNew(kind, template);
      openDetails();
    });

  return (
    <PageBody>
      <Typography level="body-sm" textColor="muted">
        {t(`cosmeticCreator.kindText.${kind}.newHint`)}
      </Typography>
      <SheetSection>
        <CosmeticRow
          grouped
          kind={kind}
          name={t("cosmeticCreator.templates.blank")}
          detail={t(`cosmeticCreator.kindText.${kind}.blankDetail`)}
          spec={createDefaultSpec(kind)}
          selected={false}
          onSelect={() => start()}
        />
      </SheetSection>

      <SheetSection label={t("cosmeticCreator.templates.pride")}>
        {templates.map((template) => {
          const name = t(`cosmeticCreator.templates.${template.key}`);
          return (
            <CosmeticRow
              key={template.key}
              grouped
              kind={kind}
              name={name}
              spec={template.spec}
              selected={false}
              onSelect={() => start({ name, spec: template.spec })}
            />
          );
        })}
      </SheetSection>
    </PageBody>
  );
});

const CosmeticCreatorLibraryPage = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const report = useReport();
  const openDetails = useOpenDetails();
  const { guard, run } = useCosmeticCreatorGuards();
  const creator = app.cosmeticCreator;
  const kind = creator.values.kind;
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState<CosmeticLibrarySort>("popular");
  const library = useCosmeticLibrary(kind, debouncedSearch, sort);
  const { data: mine } = useMyCosmetics();
  const actions = useCosmeticActions();
  const equipped = useEquippedState(kind, creator.spaceId);

  useEffect(() => {
    const timeout = setTimeout(
      () => setDebouncedSearch(search.trim()),
      LIBRARY_SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timeout);
  }, [search]);

  useEffect(() => () => creator.previewLibraryCosmetic(null), [creator]);

  const accountId = app.account?.id;
  const savedIds = new Set((mine?.saved ?? []).map((cosmetic) => cosmetic.id));
  const cosmetics = (library.data?.pages ?? []).flatMap(
    (libraryPage) => libraryPage.cosmetics,
  );
  const unequipValue: EquipValue = creator.spaceId ? "main" : null;

  const equipFromLibrary = (cosmetic: APICosmetic) =>
    run(async () => {
      if (!savedIds.has(cosmetic.id)) await actions.save(cosmetic.id);
      await actions.equip(kind, cosmetic.id, creator.spaceId);
    });

  const remix = (cosmetic: APICosmetic) =>
    guard(() =>
      run(async () => {
        const copy = await actions.remix(cosmetic.id);
        creator.load(copy);
        openDetails();
      }),
    );

  const rowActions = (cosmetic: APICosmetic): CosmeticRowAction[] => {
    const isEquipped = cosmetic.id === equipped.effectiveId;
    const isSaved = savedIds.has(cosmetic.id);
    const remixAction: CosmeticRowAction = {
      key: "remix",
      label: t("cosmeticCreator.actions.remix"),
      icon: CopyIcon,
      onPress: () => void remix(cosmetic),
    };

    if (cosmetic.authorId === accountId) return [remixAction];

    return [
      {
        key: "use",
        label: isEquipped
          ? t("cosmeticCreator.actions.unequip")
          : t("cosmeticCreator.actions.use"),
        icon: isEquipped ? XCircleIcon : CheckCircleIcon,
        onPress: () =>
          void (isEquipped
            ? run(() => actions.equip(kind, unequipValue, creator.spaceId))
            : equipFromLibrary(cosmetic)),
      },
      {
        key: "save",
        label: isSaved
          ? t("cosmeticCreator.actions.unsave")
          : t(`cosmeticCreator.kindText.${kind}.save`),
        icon: BookmarkSimpleIcon,
        iconWeight: isSaved ? "fill" : "regular",
        alwaysVisible: isSaved,
        onPress: () =>
          void run(() =>
            isSaved ? actions.unsave(cosmetic.id) : actions.save(cosmetic.id),
          ),
      },
      remixAction,
      {
        key: "report",
        label: tCommon("report.action"),
        icon: FlagIcon,
        iconWeight: "fill",
        onPress: () =>
          report.open({
            targetType: "cosmetic",
            targetId: cosmetic.id,
            contentLabel: cosmetic.name,
          }),
      },
    ];
  };

  const detail = (cosmetic: APICosmetic) =>
    [
      cosmetic.authorId === accountId
        ? t("cosmeticCreator.library.yours")
        : (cosmetic.author?.globalName ?? cosmetic.author?.username),
      cosmetic.id === equipped.effectiveId
        ? t("cosmeticCreator.yours.equipped")
        : null,
      t("fonts.uses", { count: cosmetic.useCount }),
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <PageBody>
      {creator.showingLibraryPreview ? <CosmeticCreatorPreview /> : null}
      <SheetField
        value={search}
        onChangeText={setSearch}
        placeholder={t(`cosmeticCreator.kindText.${kind}.search`)}
        accessibilityLabel={t(`cosmeticCreator.kindText.${kind}.search`)}
        autoCorrect={false}
      />
      <Box flexDirection="row" gap={0.75}>
        {LIBRARY_SORTS.map((option) => (
          <Button
            key={option}
            size="sm"
            variant={option === sort ? "soft" : "plain"}
            accessibilityState={{ selected: option === sort }}
            onPress={() => setSort(option)}
          >
            {t(`themeCreator.library.${option}`)}
          </Button>
        ))}
      </Box>

      <SheetSection>
        {cosmetics.map((cosmetic) => (
          <CosmeticRow
            key={cosmetic.id}
            grouped
            kind={cosmetic.kind}
            name={cosmetic.name}
            detail={detail(cosmetic)}
            spec={cosmetic.spec}
            selected={creator.libraryPreview?.id === cosmetic.id}
            actions={rowActions(cosmetic)}
            onSelect={() =>
              creator.previewLibraryCosmetic(
                creator.libraryPreview?.id === cosmetic.id ? null : cosmetic,
              )
            }
          />
        ))}
      </SheetSection>
      {!library.isLoading && cosmetics.length === 0 ? (
        <Typography level="body-sm" textColor="muted">
          {t(`cosmeticCreator.kindText.${kind}.libraryEmpty`)}
        </Typography>
      ) : null}

      {library.hasNextPage ? (
        <Button
          size="sm"
          color="neutral"
          loading={library.isFetchingNextPage}
          onPress={() => void library.fetchNextPage()}
        >
          {t("themeCreator.library.loadMore")}
        </Button>
      ) : null}
    </PageBody>
  );
});

const CosmeticCreatorDetailsPage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const creator = app.cosmeticCreator;
  const { values, errors, setValues } = creator;

  return (
    <SheetPage>
      <SheetSections>
        <SheetField
          label={t("cosmeticCreator.details.name")}
          caption={t("cosmeticCreator.details.nameHint")}
          value={values.name}
          maxLength={32}
          onChangeText={(name) => setValues({ name })}
          error={errors.name}
        />
        <SheetField
          label={t("cosmeticCreator.details.description")}
          caption={t("cosmeticCreator.details.descriptionHint")}
          value={values.description}
          maxLength={500}
          onChangeText={(description) => setValues({ description })}
          error={errors.description}
        />
        {values.kind === "profileEffect" ? (
          <SheetSection>
            <SheetRow
              label={t("cosmeticCreator.details.showOnProfilePage")}
              description={t("cosmeticCreator.details.showOnProfilePageHint")}
              switchValue={!!values.spec.showOnProfilePage}
              onPress={() =>
                creator.setShowOnProfilePage(!values.spec.showOnProfilePage)
              }
            />
          </SheetSection>
        ) : null}
      </SheetSections>
    </SheetPage>
  );
});

const PAGE_CONTENT: Record<CosmeticCreatorPage, () => ReactNode> = {
  yours: () => <CosmeticCreatorYoursPage />,
  new: () => <CosmeticCreatorNewPage />,
  library: () => <CosmeticCreatorLibraryPage />,
  details: () => <CosmeticCreatorDetailsPage />,
  layers: () => <CosmeticCreatorLayersPage />,
};

const TALL_PAGES = new Set<CosmeticCreatorPage>(["yours", "library", "layers"]);

export const useCosmeticCreatorSheets = () => {
  const { t } = useTranslation("settings");
  const { show } = useSheet();
  const app = useAppStore();
  const creator = app.cosmeticCreator;

  return useCallback(
    (cosmeticPage: CosmeticCreatorPage) => {
      if (!creator.panelOpen || creator.currentPage !== cosmeticPage)
        creator.togglePage(cosmeticPage);
      show(PAGE_CONTENT[cosmeticPage](), {
        key: `cosmetic-creator-${cosmeticPage}`,
        title: t(`cosmeticCreator.pages.${cosmeticPage}`),
        size: TALL_PAGES.has(cosmeticPage) ? "tall" : undefined,
      });
    },
    [creator, show, t],
  );
};
