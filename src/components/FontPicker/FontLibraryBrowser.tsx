import { Button } from "@components/Button";
import { CustomFontRow } from "@components/FontPicker/CustomFontRow";
import {
  LICENSE_LABEL_KEYS,
  useFontActions,
  useFontLibrary,
  useMyFonts,
  type FontLibrarySort,
  type LibraryFont,
} from "@components/FontPicker/useFonts";
import { useGoogleFont } from "@hooks/useGoogleFont";
import { useReport } from "@hooks/useReport";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import { formatColor, formatCustomFontIdRef } from "@mutualzz/ui-core";
import { InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import { BookmarkSimpleIcon, FlagIcon } from "phosphor-react-native";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const FONT_LIBRARY_SORTS: FontLibrarySort[] = ["popular", "new"];
const SEARCH_DEBOUNCE_MS = 400;

interface RowProps {
  font: LibraryFont;
  saved: boolean;
  own: boolean;
  pressedBackground: string;
}

const LibraryFontRow = observer(
  ({ font, saved, own, pressedBackground }: RowProps) => {
    const app = useAppStore();
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const report = useReport();
    const fontActions = useFontActions();
    const { fontFamily } = useGoogleFont(formatCustomFontIdRef(font.id));

    const runAction = async (task: () => Promise<void>) => {
      try {
        await task();
      } catch (error) {
        app.toasts.error(formatRestError(error, t("fonts.actionFailed")));
      }
    };

    const detail = [
      font.owner.globalName ?? font.owner.username,
      t("fonts.uses", { count: font.useCount }),
      font.licenseKind === "unknown"
        ? null
        : t(LICENSE_LABEL_KEYS[font.licenseKind]),
    ]
      .filter(Boolean)
      .join(" · ");

    return (
      <CustomFontRow
        title={font.displayName}
        titleFontFamily={fontFamily}
        detail={detail}
        selected={false}
        selectedBackground={pressedBackground}
        pressedBackground={pressedBackground}
        actions={[
          ...(own
            ? []
            : [
                {
                  key: "save",
                  label: saved ? t("fonts.unsave") : t("fonts.save"),
                  icon: (
                    <BookmarkSimpleIcon weight={saved ? "fill" : "regular"} />
                  ),
                  onPress: () =>
                    void runAction(() =>
                      saved
                        ? fontActions.unsave(font.id)
                        : fontActions.save(font.id),
                    ),
                },
              ]),
          {
            key: "report",
            label: tCommon("report.action"),
            icon: <FlagIcon weight="fill" />,
            onPress: () =>
              report.open({
                targetType: "font",
                targetId: font.id,
                contentLabel: font.displayName,
              }),
          },
        ]}
      />
    );
  },
);

export const FontLibraryBrowser = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { theme } = useTheme();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState<FontLibrarySort>("popular");
  const library = useFontLibrary(debouncedSearch, sort);
  const myFonts = useMyFonts();

  useEffect(() => {
    const timeout = setTimeout(
      () => setDebouncedSearch(search.trim()),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timeout);
  }, [search]);

  const pressedBackground = formatColor(theme.colors.neutral, {
    alpha: 10,
    format: "hexa",
  });
  const savedIds = new Set((myFonts.data?.saved ?? []).map((font) => font.id));
  const fonts = (library.data?.pages ?? []).flatMap((page) => page.fonts);

  return (
    <View style={styles.container}>
      <InputDefault
        fullWidth
        size="sm"
        value={search}
        onChangeText={setSearch}
        accessibilityLabel={t("fonts.searchCommunity")}
        placeholder={t("fonts.searchCommunity")}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
      />
      <View style={styles.sorts}>
        {FONT_LIBRARY_SORTS.map((option) => (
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
      <View style={styles.rows}>
        {fonts.map((font) => (
          <LibraryFontRow
            key={font.id}
            font={font}
            saved={savedIds.has(font.id)}
            own={font.ownerId === app.account?.id}
            pressedBackground={pressedBackground}
          />
        ))}
      </View>
      {!library.isLoading && fonts.length === 0 ? (
        <Typography level="body-sm" textColor="muted">
          {t("fonts.noFonts")}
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
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: 12,
    minWidth: 0,
  },
  sorts: {
    flexDirection: "row",
    gap: 4,
  },
  rows: {
    gap: 4,
  },
});
