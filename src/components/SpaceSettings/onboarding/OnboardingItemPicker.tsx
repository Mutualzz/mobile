import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { RoleIcon } from "@components/Role/RoleIcon";
import { RoleName } from "@components/Role/RoleName";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import {
  groupOnboardingChannels,
  isRoleSafeForOnboarding,
} from "@components/SpaceOnboarding/spaceOnboarding.utils";
import { useSheetPage } from "@hooks/useSheet";
import type { ColorLike } from "@mutualzz/ui-core";
import { Box, InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import { MagnifyingGlassIcon, PlusIcon, XIcon } from "phosphor-react-native";
import { type ReactNode, useState } from "react";
import { Pressable } from "react-native";

export interface OnboardingPickerItem {
  id: string;
  label: ReactNode;
  searchText: string;
  icon?: ReactNode;
  hint?: string;
  header?: boolean;
  groupKey?: string;
  groupLabel?: string;
  disabledReason?: string | null;
}

export const onboardingChannelItems = (
  space: Space,
  categoryHint: string,
): OnboardingPickerItem[] =>
  groupOnboardingChannels(space).flatMap((group) => [
    ...(group.category
      ? [
          {
            id: group.category.id,
            label: (
              <ChannelName
                name={group.category.name}
                spaceId={space.id}
                level="body-md"
                uppercase
              />
            ),
            hint: categoryHint,
            header: true,
            searchText: group.category.name ?? "",
            icon: <ChannelInlineIcon channel={group.category} size={18} />,
            groupKey: group.category.id,
            groupLabel: group.category.name ?? "",
          },
        ]
      : []),
    ...group.channels.map((channel) => ({
      id: channel.id,
      label: (
        <ChannelName name={channel.name} spaceId={space.id} level="body-md" />
      ),
      searchText: channel.name ?? "",
      icon: <ChannelInlineIcon channel={channel} size={18} />,
      groupKey: group.category?.id,
      groupLabel: group.category?.name ?? undefined,
    })),
  ]);

interface RoleBlockLabels {
  unsafe: string;
  aboveYou: string;
}

const roleDisabledReason = (
  space: Space,
  role: Role,
  labels: RoleBlockLabels,
) => {
  const me = space.members.me;
  const bypassesHierarchy =
    space.ownerId === me?.userId || !!me?.basePermissions.has("Administrator");
  if (!isRoleSafeForOnboarding(role)) return labels.unsafe;
  if (!bypassesHierarchy && role.position >= (me?.highestRole?.position ?? -1))
    return labels.aboveYou;
  return null;
};

const RoleDot = ({ color }: { color: string }) => {
  const { theme } = useTheme();
  return (
    <Box
      style={{
        width: 10,
        height: 10,
        borderRadius: 999,
        backgroundColor: color || theme.typography.colors.muted,
        opacity: color ? 1 : 0.4,
      }}
    />
  );
};

export const onboardingRoleItems = (
  space: Space,
  labels: RoleBlockLabels,
): OnboardingPickerItem[] =>
  space.roles.byHierarchy
    .filter((role) => !role.botUserId)
    .map((role) => ({
      id: role.id,
      label: (
        <RoleName
          name={role.name}
          spaceId={space.id}
          level="body-md"
          textColor={(role.color || "primary") as ColorLike}
        />
      ),
      searchText: role.name ?? "",
      icon: (
        <Box flexDirection="row" alignItems="center" gap={1}>
          <RoleDot color={role.color} />
          <RoleIcon role={role} respectSetting={false} size={16} />
        </Box>
      ),
      disabledReason: roleDisabledReason(space, role, labels),
    }));

interface PickerPageProps {
  items: OnboardingPickerItem[];
  selected: string[];
  searchPlaceholder: string;
  emptyLabel: string;
  onPick: (id: string) => void;
}

const OnboardingPickerPage = ({
  items,
  selected,
  searchPlaceholder,
  emptyLabel,
  onPick,
}: PickerPageProps) => {
  const page = useSheetPage();
  const { theme } = useTheme();
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const available = items.filter(
    (item) =>
      !selected.includes(item.id) &&
      (!query || item.searchText.toLowerCase().includes(query)),
  );

  const sections: { key: string; label?: string; rows: typeof available }[] =
    [];
  for (const item of available) {
    const sectionKey = item.groupKey ?? "ungrouped";
    const last = sections[sections.length - 1];
    if (last && last.key === sectionKey) last.rows.push(item);
    else
      sections.push({
        key: sectionKey,
        label: item.header ? undefined : item.groupLabel,
        rows: [item],
      });
  }

  return (
    <SheetPage>
      <SheetSections>
        <InputDefault
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          placeholder={searchPlaceholder}
          startDecorator={
            <MagnifyingGlassIcon
              size={16}
              color={theme.typography.colors.muted}
            />
          }
        />
        {available.length === 0 ? (
          <Box px={1} py={1.5}>
            <Typography level="body-sm" textColor="muted">
              {emptyLabel}
            </Typography>
          </Box>
        ) : (
          sections.map((section) => (
            <SheetSection key={section.key} label={section.label}>
              {section.rows.map((item) => (
                <SheetRow
                  key={item.id}
                  label={item.searchText}
                  labelNode={item.label}
                  start={item.icon}
                  description={item.disabledReason || item.hint}
                  end={
                    item.header ? (
                      <PlusIcon
                        size={14}
                        weight="bold"
                        color={theme.typography.colors.muted}
                      />
                    ) : undefined
                  }
                  disabled={!!item.disabledReason}
                  onPress={() => {
                    onPick(item.id);
                    page.pop();
                  }}
                />
              ))}
            </SheetSection>
          ))
        )}
      </SheetSections>
    </SheetPage>
  );
};

interface PickerFieldProps {
  pickerKey: string;
  items: OnboardingPickerItem[];
  selected: string[];
  max: number;
  addLabel: string;
  searchPlaceholder: string;
  emptyLabel: string;
  onChange: (selected: string[]) => void;
}

export const OnboardingItemPicker = ({
  pickerKey,
  items,
  selected,
  max,
  addLabel,
  searchPlaceholder,
  emptyLabel,
  onChange,
}: PickerFieldProps) => {
  const page = useSheetPage();
  const { theme } = useTheme();
  const selectedItems = selected
    .map((id) => items.find((item) => item.id === id))
    .filter((item): item is OnboardingPickerItem => !!item);

  return (
    <SheetSection>
      {selectedItems.map((item) => (
        <SheetRow
          key={item.id}
          label={item.searchText}
          labelNode={item.label}
          start={item.icon}
          end={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.searchText}
              hitSlop={8}
              onPress={() =>
                onChange(
                  selected.filter((selectedId) => selectedId !== item.id),
                )
              }
            >
              <XIcon
                size={16}
                weight="bold"
                color={theme.typography.colors.muted}
              />
            </Pressable>
          }
        />
      ))}
      {selected.length < max && (
        <SheetRow
          label={addLabel}
          icon={PlusIcon}
          iconWeight="bold"
          caret
          onPress={() =>
            page.push(
              <OnboardingPickerPage
                items={items}
                selected={selected}
                searchPlaceholder={searchPlaceholder}
                emptyLabel={emptyLabel}
                onPick={(id) => onChange([...selected, id])}
              />,
              { key: pickerKey, title: addLabel, size: "tall" },
            )
          }
        />
      )}
    </SheetSection>
  );
};
