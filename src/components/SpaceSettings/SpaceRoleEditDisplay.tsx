import { RolePreview } from "@components/SpaceSettings/RolePreview";
import type {
  ChangeRoleEditable,
  RoleEditable,
} from "@components/SpaceSettings/roleEditable";
import {
  SettingsSection,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import type { ColorLike } from "@mutualzz/ui-core";
import { Box, Input, Typography } from "@mutualzz/ui-native";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";

interface Props {
  changes: RoleEditable;
  disabled: boolean;
  onChange: ChangeRoleEditable;
}

export const SpaceRoleEditDisplay = ({
  changes,
  disabled,
  onChange,
}: Props) => {
  const { t } = useTranslation("space");

  return (
    <Box style={styles.container}>
      <RolePreview changes={changes} />
      <SettingsSection>
        <Box style={styles.field}>
          <Typography level="body-sm" weight={700}>
            {t("roles.display.roleName")}
            <Typography level="body-sm" color="danger" variant="plain">
              {" *"}
            </Typography>
          </Typography>
          <Input
            fullWidth
            value={changes.name}
            editable={!disabled}
            disabled={disabled}
            maxLength={64}
            accessibilityLabel={t("roles.display.roleName")}
            onChangeText={(name) => onChange({ name })}
          />
        </Box>
        <Box style={styles.field}>
          <Typography level="body-sm" weight={700}>
            {t("roles.display.roleColor")}
          </Typography>
          <Input
            type="color"
            fullWidth
            disabled={disabled}
            value={(changes.color ?? "#ffffff") as ColorLike}
            onChangeResult={({ hex }) =>
              onChange({ color: hex?.startsWith("#") ? hex : `#${hex}` })
            }
          />
        </Box>
        <SettingsToggleRow
          title={t("roles.display.hoist")}
          checked={changes.hoist}
          disabled={disabled}
          onChange={(hoist) => onChange({ hoist })}
        />
        <SettingsToggleRow
          title={t("roles.display.mentionable")}
          description={t("roles.display.mentionableHint")}
          checked={changes.mentionable}
          disabled={disabled}
          onChange={(mentionable) => onChange({ mentionable })}
        />
      </SettingsSection>
    </Box>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  field: {
    gap: 6,
  },
});
