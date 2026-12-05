import { BrowseFontsPage } from "@components/FontPicker/BrowseFontsPage";
import {
  CustomFontRow,
  type CustomFontRowAction,
} from "@components/FontPicker/CustomFontRow";
import { PublishFontPage } from "@components/FontPicker/PublishFontPage";
import {
  FONT_MIME_TYPES,
  useCustomFontName,
  useFontActions,
  useMyFonts,
} from "@components/FontPicker/useFonts";
import { IconButton } from "@components/IconButton";
import { useConfirmDelete } from "@hooks/useConfirmDelete";
import { useGoogleFont } from "@hooks/useGoogleFont";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APIFont } from "@mutualzz/types";
import {
  DEFAULT_FONT_FAMILY,
  formatColor,
  formatCustomFontIdRef,
  getFontByFamily,
  isCustomFontRef,
  parseCustomFontId,
  searchFonts,
  type FontDefinition,
} from "@mutualzz/ui-core";
import { isValidWebFontFamilyName } from "@mutualzz/validators";
import {
  Divider,
  InputDefault,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import * as DocumentPicker from "expo-document-picker";
import { observer } from "mobx-react-lite";
import {
  BookmarkSimpleIcon,
  CaretDownIcon,
  CaretRightIcon,
  CompassIcon,
  GlobeIcon,
  GlobeXIcon,
  TrashIcon,
  UploadSimpleIcon,
  XIcon,
} from "phosphor-react-native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, StyleSheet, View } from "react-native";

interface Props {
  value: string | null | undefined;
  onChange: (family: string | null) => void;
  allowClear?: boolean;
  description?: string;
  fontOwnerId?: string | null;
}

type SectionKey = "own" | "saved" | "catalog";

type PickerItem =
  | { kind: "default" }
  | { kind: "web"; family: string }
  | { kind: "header"; section: SectionKey; withDivider: boolean }
  | { kind: "own"; font: APIFont }
  | { kind: "saved"; font: APIFont }
  | { kind: "catalog"; font: FontDefinition }
  | { kind: "empty" };

const SECTION_CARET_SIZE = 12;

const providerLabel = (provider: "google" | "fontshare") =>
  provider === "fontshare" ? "Fontshare" : "Google / Bunny";

const itemKey = (item: PickerItem) => {
  switch (item.kind) {
    case "header":
      return `header-${item.section}`;
    case "own":
    case "saved":
      return `${item.kind}-${item.font.id}`;
    case "catalog":
      return `catalog-${item.font.id}`;
    default:
      return item.kind;
  }
};

export const GoogleFontPicker = observer(
  ({ value, onChange, allowClear = true, description, fontOwnerId }: Props) => {
    const { t } = useTranslation("common");
    const { t: tSettings } = useTranslation("settings");
    const app = useAppStore();
    const { theme } = useTheme();
    const page = useSheetPage();
    const confirmDelete = useConfirmDelete();
    const fontActions = useFontActions();
    const myFonts = useMyFonts();
    const customFontName = useCustomFontName(value);
    const [query, setQuery] = useState("");
    const [uploading, setUploading] = useState(false);
    const [closedSections, setClosedSections] = useState<Set<SectionKey>>(
      () => new Set(),
    );

    const ownerId = fontOwnerId ?? app.account?.id ?? null;
    const resolvedValue = value ?? DEFAULT_FONT_FAMILY;
    const { fontFamily, ready } = useGoogleFont(resolvedValue, ownerId);

    const selectedBackground = formatColor(theme.colors.primary, {
      alpha: 10,
      format: "hexa",
    });
    const pressedBackground = formatColor(theme.colors.neutral, {
      alpha: 10,
      format: "hexa",
    });
    const outlinedBorder = formatColor(theme.colors.neutral, {
      alpha: 30,
      format: "hexa",
    });
    const mutedColor = formatColor(theme.typography.colors.muted);
    const primaryColor = formatColor(theme.typography.colors.primary);

    const filteredFonts = useMemo(() => searchFonts(query), [query]);
    const selectedFont = getFontByFamily(resolvedValue);
    const trimmedQuery = query.trim();
    const lowerQuery = trimmedQuery.toLowerCase();
    const showCustomWebFont =
      trimmedQuery.length > 0 &&
      !selectedFont &&
      isValidWebFontFamilyName(trimmedQuery) &&
      !filteredFonts.some((font) => font.family.toLowerCase() === lowerQuery);

    const matchesQuery = (font: APIFont) =>
      !lowerQuery ||
      font.displayName.toLowerCase().includes(lowerQuery) ||
      !!font.familyName?.toLowerCase().includes(lowerQuery);

    const ownFonts = (myFonts.data?.fonts ?? []).filter(matchesQuery);
    const savedFonts = (myFonts.data?.saved ?? []).filter(matchesQuery);

    const runFontAction = async (action: () => Promise<unknown>) => {
      try {
        await action();
      } catch (error) {
        app.toasts.error(
          formatRestError(error, tSettings("fonts.actionFailed")),
        );
      }
    };

    const uploadFont = async () => {
      if (!ownerId) {
        app.toasts.error(tSettings("fonts.signInToUpload"));
        return;
      }

      const result = await DocumentPicker.getDocumentAsync({
        type: Object.values(FONT_MIME_TYPES),
        copyToCacheDirectory: true,
      });
      const asset = result.canceled ? null : result.assets[0];
      if (!asset) return;

      setUploading(true);
      try {
        const font = await fontActions.upload({
          uri: asset.uri,
          name: asset.name,
        });
        onChange(formatCustomFontIdRef(font.id));
        app.toasts.success(tSettings("fonts.uploadedSuccess"));
      } catch (error) {
        app.toasts.error(
          formatRestError(error, tSettings("fonts.uploadFailed")),
        );
      } finally {
        setUploading(false);
      }
    };

    const visibilityAction = (font: APIFont): CustomFontRowAction[] => {
      if (font.visibility === "private" && !font.restricted)
        return [
          {
            key: "publish",
            label: tSettings("fonts.publishAction"),
            icon: <GlobeIcon weight="fill" />,
            onPress: () =>
              page.push(<PublishFontPage font={font} />, {
                key: `publish-font-${font.id}`,
                title: tSettings("fonts.publish.title", {
                  name: font.displayName,
                }),
              }),
          },
        ];
      if (font.visibility === "public")
        return [
          {
            key: "unpublish",
            label: tSettings("fonts.unpublish"),
            icon: <GlobeXIcon weight="fill" />,
            onPress: () =>
              void runFontAction(() => fontActions.unpublish(font.id)),
          },
        ];
      if (font.restricted)
        return [
          {
            key: "restricted",
            label: tSettings("fonts.restricted"),
            icon: <GlobeIcon weight="fill" />,
            disabled: true,
            onPress: () => undefined,
          },
        ];
      return [];
    };

    const ownFontActions = (font: APIFont): CustomFontRowAction[] => [
      ...(font.status === "removed" ? [] : visibilityAction(font)),
      {
        key: "delete",
        label: tSettings("fonts.delete"),
        icon: <TrashIcon weight="fill" />,
        color: "danger",
        onPress: () =>
          void confirmDelete({
            title: tSettings("fonts.delete"),
            description: tSettings("fonts.deleteDescription", {
              name: font.displayName,
            }),
            onConfirm: () => runFontAction(() => fontActions.remove(font.id)),
          }),
      },
    ];

    const toggleSection = (section: SectionKey) =>
      setClosedSections((previous) => {
        const next = new Set(previous);
        if (next.has(section)) next.delete(section);
        else next.add(section);
        return next;
      });

    const sectionNames: Record<SectionKey, string> = {
      own: tSettings("fonts.sections.own"),
      saved: tSettings("fonts.sections.saved"),
      catalog: tSettings("fonts.sections.catalog"),
    };

    const items: PickerItem[] = [];
    if (allowClear && !trimmedQuery) items.push({ kind: "default" });
    if (showCustomWebFont) items.push({ kind: "web", family: trimmedQuery });

    const customSections: { section: SectionKey; rows: PickerItem[] }[] = [
      {
        section: "own" as const,
        rows: ownFonts.map((font) => ({ kind: "own" as const, font })),
      },
      {
        section: "saved" as const,
        rows: savedFonts.map((font) => ({ kind: "saved" as const, font })),
      },
    ].filter((group) => group.rows.length > 0);

    const catalogRows: PickerItem[] =
      filteredFonts.length === 0 && !showCustomWebFont
        ? [{ kind: "empty" }]
        : filteredFonts.map((font) => ({ kind: "catalog" as const, font }));

    customSections.forEach((group, index) => {
      items.push({
        kind: "header",
        section: group.section,
        withDivider: index > 0,
      });
      if (!closedSections.has(group.section)) items.push(...group.rows);
    });
    if (customSections.length > 0) {
      items.push({ kind: "header", section: "catalog", withDivider: true });
      if (!closedSections.has("catalog")) items.push(...catalogRows);
    } else {
      items.push(...catalogRows);
    }

    const renderCustomFont = (
      font: APIFont,
      detail: string | undefined,
      actions: CustomFontRowAction[],
      titleNote?: string,
    ) => {
      const ref = formatCustomFontIdRef(font.id);
      return (
        <CustomFontRow
          title={font.displayName}
          titleNote={titleNote}
          detail={detail}
          selected={resolvedValue === ref}
          selectedBackground={selectedBackground}
          pressedBackground={pressedBackground}
          actions={actions}
          onSelect={font.status === "removed" ? undefined : () => onChange(ref)}
        />
      );
    };

    const renderItem = ({ item }: { item: PickerItem }) => {
      switch (item.kind) {
        case "default":
          return (
            <CustomFontRow
              title={tSettings("fonts.defaultOption", {
                family: DEFAULT_FONT_FAMILY,
              })}
              selected={resolvedValue === DEFAULT_FONT_FAMILY}
              selectedBackground={selectedBackground}
              pressedBackground={pressedBackground}
              onSelect={() => onChange(null)}
            />
          );
        case "web":
          return (
            <CustomFontRow
              title={tSettings("fonts.useQuoted", { name: item.family })}
              detail={tSettings("fonts.loadFromProvider")}
              selected={resolvedValue.toLowerCase() === lowerQuery}
              selectedBackground={selectedBackground}
              pressedBackground={pressedBackground}
              onSelect={() => onChange(item.family)}
            />
          );
        case "header": {
          const open = !closedSections.has(item.section);
          const Caret = open ? CaretDownIcon : CaretRightIcon;
          return (
            <View>
              {item.withDivider ? <Divider style={styles.divider} /> : null}
              <Pressable
                accessibilityRole="button"
                aria-expanded={open}
                onPress={() => toggleSection(item.section)}
                style={[
                  styles.sectionHeader,
                  { paddingTop: item.withDivider ? 0 : 8 },
                ]}
              >
                <Typography level="label-xs">
                  {sectionNames[item.section]}
                </Typography>
                <Caret
                  weight="bold"
                  size={SECTION_CARET_SIZE}
                  color={primaryColor}
                />
              </Pressable>
            </View>
          );
        }
        case "own":
          return renderCustomFont(
            item.font,
            undefined,
            ownFontActions(item.font),
            item.font.status === "removed"
              ? tSettings("fonts.removed")
              : item.font.visibility === "public"
                ? tSettings("fonts.public")
                : tSettings("fonts.private"),
          );
        case "saved":
          return renderCustomFont(item.font, tSettings("fonts.savedLabel"), [
            {
              key: "unsave",
              label: tSettings("fonts.unsave"),
              icon: <BookmarkSimpleIcon weight="fill" />,
              onPress: () =>
                void runFontAction(() => fontActions.unsave(item.font.id)),
            },
          ]);
        case "catalog":
          return (
            <CustomFontRow
              title={item.font.family}
              detail={providerLabel(item.font.provider)}
              selected={item.font.family === resolvedValue}
              selectedBackground={selectedBackground}
              pressedBackground={pressedBackground}
              onSelect={() => onChange(item.font.family)}
            />
          );
        case "empty":
          return (
            <Typography level="body-xs" style={styles.empty}>
              {trimmedQuery
                ? tSettings("fonts.noMatch", { query: trimmedQuery })
                : tSettings("fonts.noFonts")}
            </Typography>
          );
      }
    };

    const previewLabel = (() => {
      if (parseCustomFontId(resolvedValue)) {
        return customFontName
          ? tSettings("fonts.uploadedNamed", { name: customFontName })
          : tSettings("fonts.uploaded");
      }
      if (isCustomFontRef(resolvedValue)) return tSettings("fonts.uploaded");
      if (selectedFont)
        return `${providerLabel(selectedFont.provider)} · ${selectedFont.category}`;
      return resolvedValue;
    })();

    return (
      <View style={styles.container}>
        {description ? (
          <Typography level="body-xs" style={styles.description}>
            {description}
          </Typography>
        ) : null}

        <View>
          <InputDefault
            fullWidth
            value={query}
            onChangeText={setQuery}
            placeholder={tSettings("fonts.searchPlaceholder")}
            accessibilityLabel={tSettings("fonts.searchPlaceholder")}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            endDecorator={
              <View style={styles.searchActions}>
                {query ? (
                  <IconButton
                    size="sm"
                    variant="plain"
                    accessibilityLabel={t("clear")}
                    onPress={() => setQuery("")}
                  >
                    <XIcon color={mutedColor} />
                  </IconButton>
                ) : null}
                <IconButton
                  size="sm"
                  variant="plain"
                  accessibilityLabel={t("uploadCustomFont")}
                  accessibilityHint={tSettings("fonts.uploadHint")}
                  loading={uploading}
                  disabled={!ownerId || uploading}
                  onPress={() => void uploadFont()}
                >
                  <UploadSimpleIcon />
                </IconButton>
                <IconButton
                  size="sm"
                  variant="plain"
                  accessibilityLabel={tSettings("fonts.browse")}
                  onPress={() =>
                    page.push(<BrowseFontsPage />, {
                      key: "browse-fonts",
                      title: tSettings("fonts.browse"),
                    })
                  }
                >
                  <CompassIcon weight="fill" />
                </IconButton>
              </View>
            }
          />
        </View>

        <FlatList
          data={items}
          keyExtractor={itemKey}
          renderItem={renderItem}
          style={[styles.list, { borderColor: outlinedBorder }]}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
        />

        <View
          style={[
            styles.preview,
            { borderColor: outlinedBorder, backgroundColor: pressedBackground },
          ]}
        >
          <Typography
            level="title-sm"
            truncate="single"
            style={[
              styles.previewText,
              ready && fontFamily ? { fontFamily } : null,
            ]}
          >
            {tSettings("fonts.pangram")}
          </Typography>
          <Typography
            level="body-xs"
            truncate="single"
            style={styles.previewLabel}
          >
            {previewLabel}
          </Typography>
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 0,
    gap: 12,
  },
  description: {
    opacity: 0.55,
  },
  searchActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  list: {
    flex: 1,
    minHeight: 0,
    borderWidth: 1,
    borderRadius: 10,
  },
  listContent: {
    padding: 4,
    gap: 2,
  },
  divider: {
    opacity: 0.5,
    marginVertical: 8,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingBottom: 4,
  },
  empty: {
    opacity: 0.65,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  preview: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 10,
  },
  previewText: {
    flex: 1,
    minWidth: 0,
  },
  previewLabel: {
    flexShrink: 0,
    maxWidth: "45%",
    opacity: 0.6,
  },
});
