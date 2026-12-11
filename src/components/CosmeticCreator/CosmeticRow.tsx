import { IconButton } from "@components/IconButton";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { CosmeticPressProvider } from "@components/Cosmetics/CosmeticMotion";
import { CosmeticNameplate } from "@components/Cosmetics/CosmeticNameplate";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { APICosmeticSpec, CosmeticKind } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import {
  CheckIcon,
  DotsThreeIcon,
  type IconProps,
} from "phosphor-react-native";
import { type ComponentType, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import {
  ProfileEffectThumbnail,
  ProfileFrameThumbnail,
} from "./CosmeticThumbnails";

const ROW_RADIUS = 8;
const ACTION_ICON_SIZE = 18;
const PRESSED_ALPHA = 8;
const SELECTED_ALPHA = 12;

export interface CosmeticRowAction {
  key: string;
  label: string;
  icon: ComponentType<IconProps>;
  iconWeight?: IconProps["weight"];
  danger?: boolean;
  disabled?: boolean;
  alwaysVisible?: boolean;
  onPress: () => void;
}

const CosmeticRowActionsPage = ({
  actions,
}: {
  actions: CosmeticRowAction[];
}) => {
  const page = useSheetPage();

  return (
    <SheetPage>
      <SheetSection>
        {actions.map((action) => (
          <SheetRow
            key={action.key}
            label={action.label}
            icon={action.icon}
            iconWeight={action.iconWeight}
            danger={action.danger}
            disabled={action.disabled}
            onPress={() => {
              page.pop();
              action.onPress();
            }}
          />
        ))}
      </SheetSection>
    </SheetPage>
  );
};

const MoreActionsButton = ({
  name,
  actions,
}: {
  name: string;
  actions: CosmeticRowAction[];
}) => {
  const { t } = useTranslation("common");
  const page = useSheetPage();

  return (
    <IconButton
      variant="plain"
      size={ACTION_ICON_SIZE}
      padding={6}
      accessibilityLabel={t("moreOptions")}
      onPress={() =>
        page.push(<CosmeticRowActionsPage actions={actions} />, {
          key: `cosmetic-row-actions-${name}`,
          title: name,
        })
      }
    >
      <DotsThreeIcon weight="bold" />
    </IconButton>
  );
};

interface CosmeticRowProps {
  kind?: CosmeticKind;
  name: string;
  detail?: string;
  spec: APICosmeticSpec;
  selected: boolean;
  disabled?: boolean;
  actions?: CosmeticRowAction[];
  grouped?: boolean;
  onSelect?: () => void;
}

export const CosmeticRow = observer(
  ({
    kind = "decoration",
    name,
    detail,
    spec,
    selected,
    disabled,
    actions = [],
    grouped = false,
    onSelect,
  }: CosmeticRowProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const [pressed, setPressed] = useState(false);
    const accountUser = app.account ? app.users.get(app.account.id) : null;
    const isNameplate = kind === "nameplate";
    const inlineActions = actions.filter((action) => action.alwaysVisible);
    const menuActions = actions.filter((action) => !action.alwaysVisible);
    const primaryText = theme.typography.colors.primary;
    const interactive = !disabled && !!onSelect;
    const radius = grouped ? 0 : ROW_RADIUS;
    const groupedBackground = selected
      ? formatColor(theme.colors.primary, {
          alpha: SELECTED_ALPHA,
          format: "hexa",
        })
      : pressed && !isNameplate
        ? formatColor(theme.colors.primary, {
            alpha: PRESSED_ALPHA,
            format: "hexa",
          })
        : undefined;
    const showCheck = grouped ? selected : selected && !actions.length;

    return (
      <CosmeticPressProvider pressed={pressed}>
        <View
          style={[
            {
              position: "relative",
              flexDirection: "row",
              alignItems: "center",
              minHeight: 56,
              opacity: disabled ? 0.6 : 1,
            },
            grouped
              ? { backgroundColor: groupedBackground }
              : {
                  borderRadius: ROW_RADIUS,
                  borderWidth: selected ? 2 : 1,
                  borderColor: selected
                    ? String(theme.colors.primary)
                    : formatColor(primaryText, { alpha: 16, format: "hexa" }),
                },
          ]}
        >
          {isNameplate && (
            <CosmeticNameplate
              pressed={pressed}
              radius={radius}
              specOverride={spec}
            />
          )}
          <Pressable
            disabled={!interactive}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled: !interactive }}
            onPress={onSelect}
            onPressIn={() => setPressed(true)}
            onPressOut={() => setPressed(false)}
            style={{ flex: 1, minWidth: 0, alignSelf: "stretch" }}
          >
            <Box
              flex={1}
              flexDirection="row"
              alignItems="center"
              gap={1.5}
              px={grouped ? 2 : 1.5}
              py={grouped ? 1.5 : 1}
            >
              {kind === "profileEffect" ? (
                <ProfileEffectThumbnail spec={spec} width={48} height={40} />
              ) : kind === "profileFrame" ? (
                <ProfileFrameThumbnail spec={spec} width={48} height={40} />
              ) : (
                <UserAvatar
                  user={accountUser}
                  size={32}
                  cosmeticOverrides={
                    isNameplate ? undefined : { decoration: spec }
                  }
                />
              )}
              <Box flex={1} minWidth={0} gap={0.25}>
                <Typography level="body-sm" weight={600} numberOfLines={1}>
                  {name}
                </Typography>
                {detail ? (
                  <Typography
                    level="body-xs"
                    textColor="muted"
                    numberOfLines={1}
                  >
                    {detail}
                  </Typography>
                ) : null}
              </Box>
              {showCheck ? (
                <CheckIcon size={14} weight="bold" color={primaryText} />
              ) : null}
            </Box>
          </Pressable>
          {actions.length > 0 ? (
            <Box
              flexDirection="row"
              alignItems="center"
              pr={grouped ? 1 : 0.75}
            >
              {inlineActions.map((action) => (
                <IconButton
                  key={action.key}
                  variant="plain"
                  size={ACTION_ICON_SIZE}
                  padding={6}
                  color={action.danger ? theme.colors.danger : undefined}
                  disabled={action.disabled}
                  accessibilityLabel={action.label}
                  onPress={action.onPress}
                >
                  <action.icon weight={action.iconWeight} />
                </IconButton>
              ))}
              {menuActions.length > 0 ? (
                <MoreActionsButton name={name} actions={menuActions} />
              ) : null}
            </Box>
          ) : null}
        </View>
      </CosmeticPressProvider>
    );
  },
);
