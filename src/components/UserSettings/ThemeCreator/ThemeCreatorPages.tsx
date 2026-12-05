import { Button } from "@components/Button";
import { FontLibraryBrowser } from "@components/FontPicker/FontLibraryBrowser";
import { GoogleFontPicker } from "@components/FontPicker/GoogleFontPicker";
import { IconButton } from "@components/IconButton";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import {
  useThemeLibrary,
  type ThemeLibrarySort,
} from "@components/ThemeLibrary/useThemeLibrary";
import { SettingsSliderRow } from "@components/UserSettings/SettingsField";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { APITheme } from "@mutualzz/types";
import {
  extractColors,
  DEFAULT_WALLPAPER_DARK,
  DEFAULT_WALLPAPER_LIGHT,
  extractPrimaryFontFamily,
  formatColor,
  type ColorLike,
  type ThemeWallpaper,
} from "@mutualzz/ui-core";
import { Input, Typography, useTheme } from "@mutualzz/ui-native";
import { Theme } from "@stores/objects/Theme";
import type { ThemeCreatorLoadedType } from "@stores/ThemeCreator.store";
import { sortThemes } from "@utils/index";
import { applyAdaptiveThemeValues } from "@utils/adaptation";
import { THEME_COLLECTION_ORDER } from "@utils/themeCollections";
import { observer } from "mobx-react-lite";
import {
  CaretRightIcon,
  CheckIcon,
  TrashIcon,
  WarningIcon,
} from "phosphor-react-native";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet, View } from "react-native";
import ImagePicker from "react-native-image-crop-picker";
import {
  contrastTextColors,
  findContrastIssue,
  findWorstContrastIssue,
} from "./contrast";
import {
  readTextScale,
  TEXT_SCALE_MAX,
  TEXT_SCALE_MIN,
  TEXT_SCALE_STEP,
  typographyGroups,
  type TypographyGroup,
} from "./typographyGroups";
import { useThemeCreatorActions } from "./useThemeCreatorActions";

const SWATCH_SIZE = 24;
const THEME_TYPE_FILTERS = ["all", "dark", "light"] as const;
const TYPOGRAPHY_GROUP_ORDER = Object.keys(
  typographyGroups,
) as TypographyGroup[];

type ThemeTypeFilter = (typeof THEME_TYPE_FILTERS)[number];

interface ThemeColorField {
  key: string;
  label: string;
  hints: string[];
  allowGradient?: boolean;
  read: (values: APITheme) => ColorLike;
  write: (color: ColorLike) => void;
  warning?: (values: APITheme) => string | null;
}

const solidColor = (color: ColorLike) => extractColors(color)?.[0] ?? color;

const ColorSwatch = ({ color }: { color: ColorLike }) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.swatch,
        {
          backgroundColor: String(solidColor(color)),
          borderColor: formatColor(theme.typography.colors.muted, {
            alpha: 40,
            format: "hexa",
          }),
        },
      ]}
    />
  );
};

const CaretEnd = ({ children }: { children?: ReactNode }) => {
  const { theme } = useTheme();

  return (
    <View style={styles.endRow}>
      {children}
      <CaretRightIcon
        size={20}
        weight="bold"
        color={theme.typography.colors.muted}
      />
    </View>
  );
};

const ColorWarning = ({ children }: { children: string }) => {
  const { theme } = useTheme();

  return (
    <View style={styles.warningRow}>
      <WarningIcon
        size={14}
        weight="fill"
        color={String(theme.colors.warning)}
      />
      <Typography
        level="body-xs"
        textColor={theme.colors.warning}
        style={styles.warningText}
      >
        {children}
      </Typography>
    </View>
  );
};

const ThemeColorPage = observer(({ field }: { field: ThemeColorField }) => {
  const app = useAppStore();
  const value = field.read(app.themeCreator.values);
  const warning = field.warning?.(app.themeCreator.values);

  return (
    <SheetPage>
      <View style={styles.body}>
        <Typography level="body-sm" textColor="muted">
          {field.hints.join("\n")}
        </Typography>
        <Input
          type="color"
          value={value}
          onChange={field.write}
          showRandom
          allowGradient={field.allowGradient}
          fullWidth
          defaultPickerOpen
        />
        {warning ? <ColorWarning>{warning}</ColorWarning> : null}
      </View>
    </SheetPage>
  );
});

const ThemeColorRow = observer(({ field }: { field: ThemeColorField }) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { theme } = useTheme();
  const warning = field.warning?.(app.themeCreator.values);

  return (
    <SheetRow
      label={field.label}
      description={field.hints[0]}
      accessibilityLabel={warning ? `${field.label}, ${warning}` : undefined}
      end={
        <CaretEnd>
          {warning ? (
            <WarningIcon
              size={16}
              weight="fill"
              color={String(theme.colors.warning)}
            />
          ) : null}
          <ColorSwatch color={field.read(app.themeCreator.values)} />
        </CaretEnd>
      }
      onPress={() =>
        page.push(<ThemeColorPage field={field} />, {
          key: `theme-creator-color-${field.key}`,
          title: field.label,
        })
      }
    />
  );
});

const ThemeFontPage = observer(() => {
  const app = useAppStore();
  const { values, setFontFamily } = app.themeCreator;

  return (
    <SheetPage scrollable={false}>
      <View style={styles.fillBody}>
        <GoogleFontPicker
          fontOwnerId={app.account?.id}
          value={
            extractPrimaryFontFamily(values.typography.fontFamily) ??
            values.typography.fontFamily
          }
          onChange={(family) => setFontFamily(family)}
        />
      </View>
    </SheetPage>
  );
});

const ThemeFontRow = () => {
  const { t } = useTranslation("settings");
  const page = useSheetPage();

  return (
    <SheetRow
      label={t("themeCreator.colors.appFont")}
      description={t("themeCreator.colors.appFontDescriptionShort")}
      caret
      onPress={() =>
        page.push(<ThemeFontPage />, {
          key: "theme-creator-font",
          title: t("themeCreator.colors.appFont"),
          size: "tall",
        })
      }
    />
  );
};

const ThemeTextSizesSection = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { values, setTextScale } = app.themeCreator;

  return (
    <SheetSection label={t("themeCreator.groups.textSizes")}>
      {TYPOGRAPHY_GROUP_ORDER.map((group) => {
        const scale = readTextScale(values.typography.levels, group);

        return (
          <View key={group} style={styles.sliderRow}>
            <SettingsSliderRow
              title={t(`themeCreator.textSizes.${group}`)}
              description={t(`themeCreator.textSizes.${group}Description`)}
              min={TEXT_SCALE_MIN}
              max={TEXT_SCALE_MAX}
              step={TEXT_SCALE_STEP}
              value={scale}
              formatValueLabel={(sliderValue) => `${sliderValue}%`}
              onChange={(sliderValue) => setTextScale(group, sliderValue)}
              onReset={
                scale !== 100 ? () => setTextScale(group, 100) : undefined
              }
              resetLabel={t("profile.inspector.fields.reset")}
            />
          </View>
        );
      })}
    </SheetSection>
  );
});

const ThemeDetailsPage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { values, errors, setValues } = app.themeCreator;

  return (
    <SheetPage>
      <View style={styles.body}>
        <SheetField
          label={t("themeCreator.details.themeName")}
          caption={t("themeCreator.details.themeNameDescription")}
          value={values.name}
          onChangeText={(name) => setValues({ name })}
          error={errors.name}
        />
        <SheetField
          label={t("themeCreator.details.themeDescription")}
          caption={t("themeCreator.details.themeDescriptionHint")}
          value={values.description ?? ""}
          onChangeText={(description) => setValues({ description })}
          error={errors.description}
        />
        <SheetSection>
          <SheetRow
            label={t("themeCreator.sidebar.adaptColorsAutomatically")}
            switchValue={values.adaptive}
            onPress={() => setValues({ adaptive: !values.adaptive })}
          />
        </SheetSection>
      </View>
    </SheetPage>
  );
});

const ThemeBasePage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { setBackground, setColor, setCommonColor } = app.themeCreator;

  const surfaces: ThemeColorField[] = [
    {
      key: "background",
      label: t("themeCreator.colors.background"),
      hints: [t("themeCreator.colors.backgroundDescription")],
      allowGradient: true,
      read: (values) => values.colors.background,
      write: setBackground,
    },
    {
      key: "surface",
      label: t("themeCreator.colors.surface"),
      hints: [
        t("themeCreator.colors.surfaceDescription"),
        t("themeCreator.colors.surfaceInfo"),
        t("themeCreator.colors.surfaceEmbossedHint"),
      ],
      allowGradient: true,
      read: (values) => values.colors.surface,
      write: (color) => setColor("surface", color),
    },
  ];

  const common: ThemeColorField[] = (["black", "white"] as const).map(
    (commonColor) => ({
      key: commonColor,
      label: t(`themeCreator.colors.${commonColor}`),
      hints: [t(`themeCreator.colors.${commonColor}Description`)],
      read: (values) => values.colors.common[commonColor],
      write: (color) => setCommonColor(commonColor, color),
    }),
  );

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection label={t("themeCreator.groups.surfaces")}>
          {surfaces.map((field) => (
            <ThemeColorRow key={field.key} field={field} />
          ))}
        </SheetSection>
        <SheetSection label={t("themeCreator.groups.common")}>
          {common.map((field) => (
            <ThemeColorRow key={field.key} field={field} />
          ))}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
});

const ThemeFeedbackPage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { setColor } = app.themeCreator;

  const brand: ThemeColorField[] = [
    {
      key: "primary",
      label: t("themeCreator.colors.primary"),
      hints: [
        t("themeCreator.colors.primaryDescription"),
        t("themeCreator.colors.primaryIconsHint"),
      ],
      read: (values) => values.colors.primary,
      write: (color) => setColor("primary", color),
    },
    {
      key: "neutral",
      label: t("themeCreator.colors.neutral"),
      hints: [t("themeCreator.colors.neutralDescription")],
      read: (values) => values.colors.neutral,
      write: (color) => setColor("neutral", color),
    },
  ];

  const status: ThemeColorField[] = (
    ["success", "danger", "warning", "info"] as const
  ).map((statusColor) => ({
    key: statusColor,
    label: t(`themeCreator.colors.${statusColor}`),
    hints: [t(`themeCreator.colors.${statusColor}Description`)],
    read: (values) => values.colors[statusColor],
    write: (color) => setColor(statusColor, color),
  }));

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection label={t("themeCreator.groups.brand")}>
          {brand.map((field) => (
            <ThemeColorRow key={field.key} field={field} />
          ))}
        </SheetSection>
        <SheetSection label={t("themeCreator.groups.status")}>
          {status.map((field) => (
            <ThemeColorRow key={field.key} field={field} />
          ))}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
});

const ThemeTypographyPage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { setTextColor } = app.themeCreator;

  const textColors: ThemeColorField[] = contrastTextColors.map((textColor) => ({
    key: textColor,
    label: t(`themeCreator.colors.${textColor}Text`),
    hints:
      textColor === "primary"
        ? [
            t("themeCreator.colors.primaryTextDescription"),
            t("themeCreator.colors.primaryTextHint"),
          ]
        : [t(`themeCreator.colors.${textColor}TextDescription`)],
    read: (values) => values.typography.colors[textColor],
    write: (color) => setTextColor(textColor, color),
    warning: (values) => {
      const issue = findContrastIssue(values, textColor);
      if (!issue) return null;
      return t("themeCreator.contrast.low", {
        ratio: issue.ratio.toFixed(1),
        target: issue.target,
        surface: t(`themeCreator.contrast.${issue.surface}`),
      });
    },
  }));

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          <ThemeFontRow />
        </SheetSection>
        <SheetSection label={t("themeCreator.groups.text")}>
          {textColors.map((field) => (
            <ThemeColorRow key={field.key} field={field} />
          ))}
        </SheetSection>
        <ThemeTextSizesSection />
      </SheetSections>
    </SheetPage>
  );
});

const ThemeAdaptivePage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { setBackground, setColor, setTextColor } = app.themeCreator;

  const colors: ThemeColorField[] = [
    {
      key: "base",
      label: t("themeCreator.colors.baseColor"),
      hints: [t("themeCreator.colors.baseColorDescription")],
      allowGradient: true,
      read: (values) => values.colors.background,
      write: setBackground,
      warning: (values) => {
        const issue = findWorstContrastIssue(applyAdaptiveThemeValues(values));
        if (!issue) return null;
        return t("themeCreator.contrast.adaptiveLow", {
          textColor: t(`themeCreator.colors.${issue.textColor}TextShort`),
          ratio: issue.ratio.toFixed(1),
          target: issue.target,
        });
      },
    },
    {
      key: "primary",
      label: t("themeCreator.colors.primary"),
      hints: [
        t("themeCreator.colors.primaryDescription"),
        t("themeCreator.colors.primaryIconsHint"),
      ],
      read: (values) => values.colors.primary,
      write: (color) => setColor("primary", color),
    },
    {
      key: "baseText",
      label: t("themeCreator.colors.baseText"),
      hints: [
        t("themeCreator.colors.primaryTextDescription"),
        t("themeCreator.colors.primaryTextHint"),
      ],
      read: (values) => values.typography.colors.primary,
      write: (color) => setTextColor("primary", color),
    },
  ];

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          <ThemeFontRow />
        </SheetSection>
        <SheetSection label={t("themeCreator.categories.colors")}>
          {colors.map((field) => (
            <ThemeColorRow key={field.key} field={field} />
          ))}
        </SheetSection>
        <ThemeTextSizesSection />
      </SheetSections>
    </SheetPage>
  );
});

interface WallpaperSlider {
  key: keyof ThemeWallpaper;
  max: number;
  unit: "%" | "px";
}

const WALLPAPER_IMAGE_SLIDERS: WallpaperSlider[] = [
  { key: "brightness", max: 200, unit: "%" },
  { key: "saturation", max: 200, unit: "%" },
  { key: "overlay", max: 100, unit: "%" },
  { key: "blur", max: 40, unit: "px" },
];

const WALLPAPER_SURFACE_SLIDERS: WallpaperSlider[] = [
  { key: "chrome", max: 100, unit: "%" },
  { key: "content", max: 100, unit: "%" },
  { key: "card", max: 100, unit: "%" },
  { key: "popout", max: 100, unit: "%" },
  { key: "composer", max: 100, unit: "%" },
];

const WallpaperSliderRow = observer(
  ({ slider }: { slider: WallpaperSlider }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const { values, setWallpaperValue, resetWallpaperValue } = app.themeCreator;
    const wallpaperDefaults =
      values.type === "light"
        ? DEFAULT_WALLPAPER_LIGHT
        : DEFAULT_WALLPAPER_DARK;
    const storedValue = values.wallpaper?.[slider.key];
    const currentValue = storedValue ?? wallpaperDefaults[slider.key];

    return (
      <View style={styles.sliderRow}>
        <SettingsSliderRow
          title={t(`themeCreator.wallpaper.${slider.key}`)}
          description={t(`themeCreator.wallpaper.${slider.key}Description`)}
          min={0}
          max={slider.max}
          step={1}
          value={currentValue}
          formatValueLabel={(sliderValue) => `${sliderValue}${slider.unit}`}
          onChange={(sliderValue) => setWallpaperValue(slider.key, sliderValue)}
          onReset={
            storedValue != null
              ? () => resetWallpaperValue(slider.key)
              : undefined
          }
          resetLabel={t("profile.inspector.fields.reset")}
        />
      </View>
    );
  },
);

const ThemeWallpaperSurfacesPage = () => (
  <SheetPage>
    <SheetSections>
      <SheetSection>
        {WALLPAPER_SURFACE_SLIDERS.map((slider) => (
          <WallpaperSliderRow key={slider.key} slider={slider} />
        ))}
      </SheetSection>
    </SheetSections>
  </SheetPage>
);

const ThemeWallpaperPage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const {
    values,
    pendingBackgroundPreviewUrl,
    setPendingBackgroundFile,
    markClearBackgroundImage,
    clearBackgroundImage,
  } = app.themeCreator;
  const page = useSheetPage();

  const existingUrl =
    !clearBackgroundImage && !pendingBackgroundPreviewUrl && values.id
      ? Theme.resolveBackgroundImageUrl(values.id, values.backgroundImage)
      : null;
  const previewUrl = pendingBackgroundPreviewUrl || existingUrl;

  const pickBackgroundImage = () => {
    ImagePicker.openPicker({
      mediaType: "photo",
      cropping: false,
      includeBase64: false,
    })
      .then((image) => {
        setPendingBackgroundFile({
          uri: image.path,
          type: image.mime ?? "image/jpeg",
          name: image.filename ?? "background.jpg",
        });
      })
      .catch(() => {
        return;
      })
      .finally(() => {
        void ImagePicker.clean();
      });
  };

  return (
    <SheetPage>
      <View style={styles.body}>
        <View style={styles.fieldGroup}>
          <Typography level="body-sm" weight={500}>
            {t("themeCreator.colors.backgroundImage")}
          </Typography>
          <Typography level="body-xs" textColor="muted">
            {t("themeCreator.colors.backgroundImageDescription")}
          </Typography>
        </View>
        {previewUrl ? (
          <Image
            source={{ uri: previewUrl }}
            style={styles.wallpaperPreview}
            resizeMode="cover"
          />
        ) : null}
        <View style={styles.buttonRow}>
          <Button expand variant="soft" onPress={pickBackgroundImage}>
            {t("themeCreator.colors.chooseBackgroundImage")}
          </Button>
          {previewUrl || values.backgroundImage ? (
            <Button
              expand
              variant="plain"
              color="danger"
              onPress={() => markClearBackgroundImage()}
            >
              {t("themeCreator.colors.removeBackgroundImage")}
            </Button>
          ) : null}
        </View>
        {previewUrl ? (
          <SheetSections>
            <SheetSection label={t("themeCreator.groups.image")}>
              {WALLPAPER_IMAGE_SLIDERS.map((slider) => (
                <WallpaperSliderRow key={slider.key} slider={slider} />
              ))}
            </SheetSection>
            <SheetSection>
              <SheetRow
                label={t("themeCreator.groups.surfaceOpacity")}
                caret
                onPress={() =>
                  page.push(<ThemeWallpaperSurfacesPage />, {
                    key: "theme-creator-wallpaper-surfaces",
                    title: t("themeCreator.groups.surfaceOpacity"),
                  })
                }
              />
            </SheetSection>
          </SheetSections>
        ) : (
          <Typography level="body-xs" textColor="muted">
            {t("themeCreator.wallpaper.empty")}
          </Typography>
        )}
      </View>
    </SheetPage>
  );
});

const ThemeRowSwatch = ({ theme }: { theme: Pick<Theme, "colors"> }) => (
  <View
    style={[
      styles.themeSwatch,
      { backgroundColor: String(solidColor(theme.colors.background)) },
    ]}
  >
    <View
      style={[
        styles.themeSwatchStripe,
        { backgroundColor: String(solidColor(theme.colors.primary)) },
      ]}
    />
  </View>
);

interface LibraryGroup {
  key: string;
  title: string;
  source: ThemeCreatorLoadedType;
  themes: Theme[];
}

const LIBRARY_SORTS: ThemeLibrarySort[] = ["popular", "new"];
const STYLE_FILTERS = ["all", "normal", "gradient"] as const;
type StyleFilter = (typeof STYLE_FILTERS)[number];
const LIBRARY_TABS = ["themesTab", "fontsTab"] as const;
const LIBRARY_SEARCH_DEBOUNCE_MS = 400;
type LibraryTab = (typeof LIBRARY_TABS)[number];

const ThemeLibraryPage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { theme: uiTheme } = useTheme();
  const creator = app.themeCreator;
  const { values, spaceId } = creator;
  const { deleteTheme } = useThemeCreatorActions();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<ThemeTypeFilter>("all");
  const [styleFilter, setStyleFilter] = useState<StyleFilter>("all");
  const [sort, setSort] = useState<ThemeLibrarySort>("popular");
  const [tab, setTab] = useState<LibraryTab>("themesTab");
  const community = useThemeLibrary({
    query: debouncedSearch,
    type: typeFilter === "all" ? undefined : typeFilter,
    style: styleFilter === "all" ? undefined : styleFilter,
    sort,
  });

  useEffect(() => {
    const timeout = setTimeout(
      () => setDebouncedSearch(search.trim()),
      LIBRARY_SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timeout);
  }, [search]);

  const query = search.trim().toLowerCase();
  const matching = (themes: Theme[]) =>
    sortThemes(
      themes.filter(
        (theme) =>
          (typeFilter === "all" || theme.type === typeFilter) &&
          (styleFilter === "all" || theme.style === styleFilter) &&
          (!query || theme.name.toLowerCase().includes(query)),
      ),
    );

  const builtInThemes = matching(
    app.themes.all.filter((theme) => !theme.authorId && !theme.spaceId),
  );

  const groups: LibraryGroup[] = [
    {
      key: "custom",
      title: spaceId
        ? t("themeCreator.library.spaceThemes")
        : t("themeCreator.library.yourThemes"),
      source: "custom" as const,
      themes: matching(
        app.themes.all.filter((theme) =>
          spaceId
            ? theme.spaceId === spaceId
            : theme.authorId === app.account?.id && !theme.spaceId,
        ),
      ),
    },
    {
      key: "saved",
      title: t("appearance.savedThemes"),
      source: "library" as const,
      themes: matching(app.themes.saved),
    },
    {
      key: "drafts",
      title: t("themeCreator.library.drafts"),
      source: "draft" as const,
      themes: matching(app.drafts.themes.map((draft) => new Theme(app, draft))),
    },
    ...THEME_COLLECTION_ORDER.map((collection) => ({
      key: collection,
      title: t(`themeCreator.library.collections.${collection}`),
      source: "default" as const,
      themes: builtInThemes.filter(
        (theme) => (theme.collection ?? "classic") === collection,
      ),
    })),
  ].filter((group) => group.themes.length > 0);

  const listedIds = new Set(
    groups.flatMap((group) => group.themes.map((theme) => theme.id)),
  );
  const communityThemes = (community.data?.pages ?? [])
    .flatMap((page) => page.themes)
    .filter((theme) => !listedIds.has(theme.id));

  const communityDetail = (theme: APITheme) =>
    [
      theme.author?.globalName ?? theme.author?.username,
      t("fonts.uses", { count: theme.useCount ?? 0 }),
    ]
      .filter(Boolean)
      .join(" · ");

  const deleteHandler = (theme: Theme, source: ThemeCreatorLoadedType) => {
    if (source === "draft")
      return () => app.drafts.deleteThemeDraft(Theme.serialize(theme));
    if (source === "custom") return () => deleteTheme(theme.id);
    return undefined;
  };

  const selectedCheck = (
    <CheckIcon
      size={20}
      weight="bold"
      color={uiTheme.typography.colors.primary}
    />
  );

  const renderGroup = (group: LibraryGroup) => (
    <SheetSection key={group.key} label={group.title}>
      {group.themes.map((theme) => {
        const selected = group.source !== "default" && values.id === theme.id;
        const onDelete = deleteHandler(theme, group.source);
        const deleteLabel =
          group.source === "draft"
            ? t("themeCreator.actions.deleteDraft")
            : t("themeCreator.actions.deleteTheme");

        return (
          <SheetRow
            key={`${group.key}-${theme.id || theme.name}`}
            label={theme.name}
            description={
              theme.isRemoved
                ? t("themeCreator.library.removed")
                : (theme.description ?? undefined)
            }
            start={<ThemeRowSwatch theme={theme} />}
            checked={selected}
            end={
              <View style={styles.endRow}>
                {selected ? selectedCheck : null}
                {onDelete ? (
                  <IconButton
                    variant="plain"
                    color={uiTheme.colors.danger}
                    size={18}
                    padding={6}
                    accessibilityLabel={deleteLabel}
                    onPress={onDelete}
                  >
                    <TrashIcon weight="fill" />
                  </IconButton>
                ) : null}
              </View>
            }
            onPress={() =>
              creator.openTheme(Theme.serialize(theme), group.source)
            }
          />
        );
      })}
    </SheetSection>
  );

  const communityGroup = (
    <View style={styles.communityGroup}>
      <View style={styles.communityHeader}>
        <Typography level="label-xs">
          {t("themeCreator.library.community")}
        </Typography>
        <View style={styles.filterRow}>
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
        </View>
      </View>
      <SheetSection>
        {communityThemes.map((theme) => {
          const selected = values.id === theme.id;
          return (
            <SheetRow
              key={`community-${theme.id}`}
              label={theme.name}
              description={communityDetail(theme)}
              start={<ThemeRowSwatch theme={theme} />}
              checked={selected}
              end={selected ? selectedCheck : undefined}
              onPress={() => creator.openTheme(theme, "library")}
            />
          );
        })}
      </SheetSection>
      {community.hasNextPage ? (
        <Button
          size="sm"
          color="neutral"
          loading={community.isFetchingNextPage}
          onPress={() => void community.fetchNextPage()}
        >
          {t("themeCreator.library.loadMore")}
        </Button>
      ) : null}
    </View>
  );

  const tabs = (
    <View style={styles.filterRow}>
      {LIBRARY_TABS.map((option) => (
        <Button
          key={option}
          size="sm"
          variant={option === tab ? "soft" : "plain"}
          accessibilityState={{ selected: option === tab }}
          onPress={() => setTab(option)}
        >
          {t(`themeCreator.library.${option}`)}
        </Button>
      ))}
    </View>
  );

  if (tab === "fontsTab")
    return (
      <SheetPage>
        <View style={styles.body}>
          {tabs}
          <FontLibraryBrowser />
        </View>
      </SheetPage>
    );

  return (
    <SheetPage>
      <View style={styles.body}>
        {tabs}
        <SheetField
          value={search}
          onChangeText={setSearch}
          placeholder={t("profile.inspector.appearance.searchThemes")}
          accessibilityLabel={t("profile.inspector.appearance.searchThemes")}
          autoCorrect={false}
        />
        <View style={styles.filterRow}>
          {THEME_TYPE_FILTERS.map((filter) => (
            <Button
              key={filter}
              size="sm"
              variant={filter === typeFilter ? "soft" : "plain"}
              accessibilityState={{ selected: filter === typeFilter }}
              onPress={() => setTypeFilter(filter)}
            >
              {filter === "all"
                ? t("themeCreator.manage.all")
                : t(`themeCreator.filters.${filter}`)}
            </Button>
          ))}
        </View>
        <View style={styles.filterRow}>
          {STYLE_FILTERS.map((filter) => (
            <Button
              key={filter}
              size="sm"
              variant={filter === styleFilter ? "soft" : "plain"}
              accessibilityState={{ selected: filter === styleFilter }}
              onPress={() => setStyleFilter(filter)}
            >
              {filter === "all"
                ? t("themeCreator.manage.all")
                : t(`themeCreator.filters.${filter}`)}
            </Button>
          ))}
        </View>
        <SheetSections>
          {groups
            .filter((group) => group.source !== "default")
            .map(renderGroup)}
          {communityThemes.length > 0 ? communityGroup : null}
          {groups
            .filter((group) => group.source === "default")
            .map(renderGroup)}
        </SheetSections>
        {groups.length === 0 && communityThemes.length === 0 ? (
          <Typography level="body-sm" textColor="muted">
            {t("profile.inspector.appearance.noThemesFound")}
          </Typography>
        ) : null}
      </View>
    </SheetPage>
  );
});

export function useThemeCreatorSheets() {
  const { show } = useSheet();
  const { t } = useTranslation("settings");

  const openLibrary = useCallback(
    () =>
      show(<ThemeLibraryPage />, {
        key: "theme-creator-library",
        title: t("themeCreator.pages.library"),
        size: "tall",
      }),
    [show, t],
  );

  const openDetails = useCallback(
    () =>
      show(<ThemeDetailsPage />, {
        key: "theme-creator-details",
        title: t("themeCreator.pages.details"),
      }),
    [show, t],
  );

  const openBase = useCallback(
    () =>
      show(<ThemeBasePage />, {
        key: "theme-creator-base",
        title: t("themeCreator.pages.base"),
      }),
    [show, t],
  );

  const openFeedback = useCallback(
    () =>
      show(<ThemeFeedbackPage />, {
        key: "theme-creator-feedback",
        title: t("themeCreator.pages.feedback"),
      }),
    [show, t],
  );

  const openTypography = useCallback(
    () =>
      show(<ThemeTypographyPage />, {
        key: "theme-creator-typography",
        title: t("themeCreator.pages.typography"),
      }),
    [show, t],
  );

  const openAdaptive = useCallback(
    () =>
      show(<ThemeAdaptivePage />, {
        key: "theme-creator-adaptive",
        title: t("themeCreator.pages.adaptive"),
      }),
    [show, t],
  );

  const openWallpaper = useCallback(
    () =>
      show(<ThemeWallpaperPage />, {
        key: "theme-creator-wallpaper",
        title: t("themeCreator.pages.wallpaper"),
      }),
    [show, t],
  );

  return {
    openLibrary,
    openDetails,
    openBase,
    openFeedback,
    openTypography,
    openAdaptive,
    openWallpaper,
  };
}

const styles = StyleSheet.create({
  body: {
    gap: 16,
    paddingBottom: 8,
  },
  fillBody: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: 16,
  },
  fieldGroup: {
    gap: 2,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 8,
  },
  filterRow: {
    flexDirection: "row",
    gap: 6,
  },
  communityGroup: {
    gap: 8,
  },
  communityHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  endRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  warningRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  warningText: {
    flex: 1,
    minWidth: 0,
  },
  sliderRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  swatch: {
    width: SWATCH_SIZE,
    height: SWATCH_SIZE,
    borderRadius: 6,
    borderWidth: 1,
  },
  themeSwatch: {
    width: SWATCH_SIZE,
    height: SWATCH_SIZE,
    borderRadius: 6,
    overflow: "hidden",
  },
  themeSwatchStripe: {
    width: 5,
    height: "100%",
  },
  wallpaperPreview: {
    width: "100%",
    height: 120,
    borderRadius: 8,
  },
});
