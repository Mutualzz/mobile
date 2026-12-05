import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { useAppStore } from "@hooks/useStores";
import {
  extractColors,
  extractGradientInfo,
  formatColor,
  type ColorLike,
} from "@mutualzz/ui-core";
import {
  angleToSkia,
  Box,
  InputDefault,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import { Canvas, LinearGradient, Rect, vec } from "@shopify/react-native-skia";
import type { Theme } from "@stores/objects/Theme";
import { sortThemes } from "@utils/index";
import { THEME_COLLECTION_ORDER } from "@utils/themeCollections";
import { observer } from "mobx-react-lite";
import { CheckIcon, TrashIcon } from "phosphor-react-native";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from "react-native";

export const THEME_TYPE_FILTERS = ["all", "dark", "light"] as const;

export type ThemeTypeFilter = (typeof THEME_TYPE_FILTERS)[number];

interface RowTheme {
  colors: Pick<Theme["colors"], "background" | "primary">;
  typography: { colors: Pick<Theme["typography"]["colors"], "primary"> };
}

const solidColor = (color: ColorLike) =>
  formatColor(extractColors(color)?.[0] ?? color);

const ThemeRowBackground = ({ background }: { background: ColorLike }) => {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const gradient = extractGradientInfo(background);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((current) =>
      current.width === width && current.height === height
        ? current
        : { width, height },
    );
  };

  if (!gradient) {
    return (
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: formatColor(background) },
        ]}
      />
    );
  }

  const { start, end } = angleToSkia(gradient.angle, size.width, size.height);
  const colors = gradient.colors.map((color) => formatColor(color));

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={handleLayout}
    >
      {size.width > 0 ? (
        <Canvas style={StyleSheet.absoluteFill}>
          <Rect x={0} y={0} width={size.width} height={size.height}>
            <LinearGradient
              start={vec(start.x, start.y)}
              end={vec(end.x, end.y)}
              colors={colors}
              positions={
                gradient.positions.length === colors.length
                  ? gradient.positions
                  : undefined
              }
            />
          </Rect>
        </Canvas>
      ) : null}
    </View>
  );
};

interface ThemeRowProps {
  name: string;
  description?: string | null;
  selected: boolean;
  onSelect: () => void;
  theme?: RowTheme;
  onDelete?: () => void;
  deleteLabel?: string;
  detail?: string;
}

export const ThemeRow = ({
  name,
  description,
  detail,
  selected,
  onSelect,
  theme: rowTheme,
  onDelete,
  deleteLabel,
}: ThemeRowProps) => {
  const { theme } = useTheme();
  const textColor = rowTheme
    ? solidColor(rowTheme.typography.colors.primary)
    : formatColor(theme.typography.colors.primary);

  return (
    <View
      style={[
        styles.outline,
        { borderColor: selected ? theme.colors.primary : "transparent" },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={name}
        accessibilityHint={description ?? undefined}
        onPress={onSelect}
        style={[
          styles.row,
          {
            paddingRight: onDelete ? 40 : 12,
            borderColor: formatColor(theme.typography.colors.primary, {
              alpha: 16,
              format: "hexa",
            }),
          },
        ]}
      >
        {rowTheme ? (
          <>
            <ThemeRowBackground background={rowTheme.colors.background} />
            <View
              pointerEvents="none"
              style={[
                styles.stripe,
                { backgroundColor: solidColor(rowTheme.colors.primary) },
              ]}
            />
          </>
        ) : null}
        <Typography
          truncate="single"
          style={[styles.name, { color: textColor }]}
        >
          {name}
        </Typography>
        {detail ? (
          <Typography
            truncate="single"
            style={[styles.detail, { color: textColor }]}
          >
            {detail}
          </Typography>
        ) : null}
        {selected ? (
          <CheckIcon size={14} weight="bold" color={textColor} />
        ) : null}
      </Pressable>
      {onDelete ? (
        <View style={styles.deleteSlot}>
          <IconButton
            size="sm"
            variant="plain"
            color="danger"
            accessibilityLabel={deleteLabel}
            onPress={onDelete}
          >
            <TrashIcon weight="fill" />
          </IconButton>
        </View>
      ) : null}
    </View>
  );
};

interface ThemeListProps {
  selectedId: string | null;
  onSelect: (theme: Theme) => void;
  noneLabel: string;
  noneTheme?: RowTheme;
  onSelectNone: () => void;
  onDelete?: (themeId: string) => void;
  spaceId?: string;
  customLabel?: string;
  customEmptyLabel?: string;
}

export const ThemeList = observer(
  ({
    selectedId,
    onSelect,
    noneLabel,
    noneTheme,
    onSelectNone,
    onDelete,
    spaceId,
    customLabel,
    customEmptyLabel,
  }: ThemeListProps) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const [search, setSearch] = useState("");
    const [typeFilter, setTypeFilter] = useState<ThemeTypeFilter>("all");

    const query = search.trim().toLowerCase();
    const themes = sortThemes(
      app.themes.all.filter(
        (theme) =>
          (typeFilter === "all" || theme.type === typeFilter) &&
          (!query || theme.name.toLowerCase().includes(query)),
      ),
    );
    const listedThemes = themes.filter((theme) => !theme.isRemoved);
    const customThemes = themes.filter((theme) =>
      spaceId
        ? theme.spaceId === spaceId
        : theme.authorId === app.account?.id && !theme.spaceId,
    );
    const savedThemes = listedThemes.filter(
      (theme) =>
        (app.themes.isSaved(theme.id) ||
          (theme.id === selectedId && !!theme.authorId)) &&
        !customThemes.some((custom) => custom.id === theme.id),
    );
    const showEmptyCustom =
      customThemes.length === 0 && !query && !!customEmptyLabel;
    const groups = THEME_COLLECTION_ORDER.map((collection) => ({
      collection,
      themes: themes.filter(
        (theme) =>
          !theme.authorId &&
          !theme.spaceId &&
          (theme.collection ?? "classic") === collection,
      ),
    })).filter((group) => group.themes.length > 0);

    const renderRows = (rowThemes: Theme[], own: boolean) => (
      <Box style={styles.rows}>
        {rowThemes.map((theme) => (
          <ThemeRow
            key={theme.id}
            name={theme.name}
            description={theme.description}
            theme={theme}
            detail={
              theme.isRemoved ? t("themeCreator.library.removed") : undefined
            }
            selected={theme.id === selectedId}
            onSelect={() => {
              if (!theme.isRemoved) onSelect(theme);
            }}
            onDelete={own && onDelete ? () => onDelete(theme.id) : undefined}
            deleteLabel={t("themeCreator.actions.deleteTheme")}
          />
        ))}
      </Box>
    );

    const group = (key: string, title: string, children: ReactNode) => (
      <Box key={key} style={styles.group}>
        <Typography level="label-xs">{title}</Typography>
        {children}
      </Box>
    );

    return (
      <Box style={styles.container}>
        <Box style={styles.controls}>
          <InputDefault
            fullWidth
            size="sm"
            value={search}
            onChangeText={setSearch}
            accessibilityLabel={t("profile.inspector.appearance.searchThemes")}
            placeholder={t("profile.inspector.appearance.searchThemes")}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          <Box style={styles.filters}>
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
          </Box>
        </Box>

        <Box style={styles.sections}>
          {!query ? (
            <ThemeRow
              name={noneLabel}
              theme={noneTheme}
              selected={selectedId === null}
              onSelect={onSelectNone}
            />
          ) : null}
          {customThemes.length > 0 || showEmptyCustom
            ? group(
                "custom",
                customLabel ?? t("appearance.yourThemes"),
                showEmptyCustom ? (
                  <Typography level="body-sm" textColor="muted">
                    {customEmptyLabel}
                  </Typography>
                ) : (
                  renderRows(customThemes, true)
                ),
              )
            : null}
          {savedThemes.length > 0
            ? group(
                "saved",
                t("appearance.savedThemes"),
                renderRows(savedThemes, false),
              )
            : null}
          {groups.map((themeGroup) =>
            group(
              themeGroup.collection,
              t(`themeCreator.library.collections.${themeGroup.collection}`),
              renderRows(themeGroup.themes, false),
            ),
          )}
          {groups.length === 0 &&
          customThemes.length === 0 &&
          savedThemes.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("profile.inspector.appearance.noThemesFound")}
            </Typography>
          ) : null}
        </Box>
      </Box>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    gap: 12,
    minWidth: 0,
  },
  controls: {
    gap: 8,
  },
  filters: {
    flexDirection: "row",
    gap: 3,
  },
  sections: {
    gap: 20,
  },
  group: {
    gap: 8,
  },
  rows: {
    gap: 10,
  },
  outline: {
    position: "relative",
    minWidth: 0,
    borderWidth: 2,
    borderRadius: 9,
    padding: 1,
  },
  row: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 40,
    paddingLeft: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderRadius: 6,
  },
  stripe: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 5,
  },
  name: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    fontWeight: "600",
  },
  detail: {
    flexShrink: 1,
    minWidth: 0,
    maxWidth: "50%",
    fontSize: 12,
    fontWeight: "400",
    opacity: 0.7,
  },
  deleteSlot: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 9,
    justifyContent: "center",
  },
});
