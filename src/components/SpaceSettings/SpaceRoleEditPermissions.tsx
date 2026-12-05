import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { spacePermissionGroups } from "@components/SpaceSettings/permissionGroups";
import type {
  ChangeRoleEditable,
  RoleEditable,
} from "@components/SpaceSettings/roleEditable";
import {
  SettingsSection,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  BitField,
  permissionFlags,
  type PermissionFlag,
} from "@mutualzz/bitfield";
import {
  filterPermissionGroups,
  type PermissionGroupDef,
} from "@mutualzz/client";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { CaretDownIcon, MagnifyingGlassIcon } from "phosphor-react-native";
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";

interface Category {
  id: string;
  title: string;
}

interface Props {
  changes: RoleEditable;
  disabled: boolean;
  onChange: ChangeRoleEditable;
}

const JUMP_DELAY_MS = 50;

const PermissionCategoryPage = ({
  categories,
  onJump,
}: {
  categories: Category[];
  onJump: (categoryId: string) => void;
}) => {
  const page = useSheetPage();

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {categories.map((category) => (
            <SheetRow
              key={category.id}
              label={category.title}
              onPress={() => {
                void page.close();
                onJump(category.id);
              }}
            />
          ))}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

export const SpaceRoleEditPermissions = observer(
  ({ changes, disabled, onChange }: Props) => {
    const { t } = useTranslation("space");
    const app = useAppStore();
    const { show } = useSheet();
    const scrollRef = useRef<ScrollView>(null);
    const categoryOffsets = useRef<Record<string, number>>({});
    const [search, setSearch] = useState("");

    const permissions = BitField.fromString(
      permissionFlags,
      (changes.allow ?? 0n).toString(),
    );

    const groups = useMemo(
      (): PermissionGroupDef<PermissionFlag>[] =>
        spacePermissionGroups.map((group) => ({
          id: group.id,
          title: t(group.titleKey),
          items: group.items.map((item) => {
            const flag = item.flag as PermissionFlag;

            return {
              flag,
              label: t(item.labelKey),
              description:
                flag === "Administrator" ? (
                  <Typography level="body-sm" textColor="muted">
                    {t(
                      "roles.permissions.flags.Administrator.descriptionBefore",
                    )}{" "}
                    <Typography
                      level="body-sm"
                      color="danger"
                      variant="plain"
                      weight={700}
                    >
                      {t(
                        "roles.permissions.flags.Administrator.descriptionDanger",
                      )}
                    </Typography>
                    .
                  </Typography>
                ) : (
                  t(item.descriptionKey)
                ),
            };
          }),
        })),
      [t],
    );

    const visibleGroups = filterPermissionGroups(groups, search);
    const categories = groups.map(({ id, title }) => ({ id, title }));

    const togglePermission = (flag: PermissionFlag) => {
      const next = permissions.has(flag)
        ? permissions.remove(flag)
        : permissions.add(flag);
      onChange({ allow: next.bits });
    };

    const jumpToCategory = (categoryId: string) => {
      setSearch("");
      setTimeout(() => {
        const offset = categoryOffsets.current[categoryId];
        if (offset === undefined) return;
        scrollRef.current?.scrollTo({ y: Math.max(offset - 8, 0) });
      }, JUMP_DELAY_MS);
    };

    const openCategories = () =>
      show(
        <PermissionCategoryPage
          categories={categories}
          onJump={jumpToCategory}
        />,
        {
          key: "permission-categories",
          title: t("roles.permissions.jumpToCategory"),
        },
      );

    return (
      <Box style={styles.container}>
        <Paper
          variant="elevation"
          elevation={app.settings?.preferEmbossed ? 5 : 3}
          style={styles.controls}
        >
          <InputDefault
            fullWidth
            value={search}
            onChangeText={setSearch}
            placeholder={t("roles.permissions.searchPlaceholder")}
            accessibilityLabel={t("roles.permissions.searchPlaceholder")}
            startDecorator={<MagnifyingGlassIcon size={16} />}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          <Box style={styles.controlsRow}>
            {categories.length > 1 ? (
              <Button
                size="sm"
                variant="soft"
                color="neutral"
                endDecorator={<CaretDownIcon size={14} weight="bold" />}
                onPress={openCategories}
              >
                {t("roles.permissions.jumpToCategory")}
              </Button>
            ) : null}
            <Box style={styles.spacer} />
            <Button
              size="sm"
              variant="soft"
              color="danger"
              disabled={disabled || permissions.toArray().length === 0}
              onPress={() => onChange({ allow: 0n })}
            >
              {t("roles.permissions.clear")}
            </Button>
          </Box>
        </Paper>

        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {visibleGroups.length === 0 ? (
            <Typography textColor="muted" style={styles.empty}>
              {t("roles.permissions.emptySearch")}
            </Typography>
          ) : null}
          {visibleGroups.map((group) => (
            <Box
              key={group.id}
              onLayout={(event) => {
                categoryOffsets.current[group.id] = event.nativeEvent.layout.y;
              }}
            >
              <SettingsSection title={group.title}>
                {group.items.map((item) => (
                  <SettingsToggleRow
                    key={item.flag}
                    title={String(item.label)}
                    description={item.description}
                    checked={permissions.has(item.flag)}
                    disabled={disabled}
                    onChange={() => togglePermission(item.flag)}
                  />
                ))}
              </SettingsSection>
            </Box>
          ))}
        </ScrollView>
      </Box>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  controls: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 8,
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  spacer: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 20,
  },
  empty: {
    textAlign: "center",
    paddingVertical: 16,
  },
});
