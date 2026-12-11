import { ChannelNameField } from "@components/Channel/ChannelNameField";
import {
  RoleIconPicker,
  type RoleIconChange,
} from "@components/SpaceSettings/RoleIconPicker";
import { RoleNameStyleRow } from "@components/SpaceSettings/RoleNameStyleRow";
import { RolePreview } from "@components/SpaceSettings/RolePreview";
import type {
  ChangeRoleEditable,
  RoleEditable,
} from "@components/SpaceSettings/roleEditable";
import {
  SettingsSection,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import { Box } from "@mutualzz/ui-native";
import type { Role } from "@stores/objects/Role";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";

interface Props {
  role: Role;
  changes: RoleEditable;
  iconChange: RoleIconChange | null;
  disabled: boolean;
  onChange: ChangeRoleEditable;
  onIconChange: (change: RoleIconChange | null) => void;
}

export const SpaceRoleEditDisplay = ({
  role,
  changes,
  iconChange,
  disabled,
  onChange,
  onIconChange,
}: Props) => {
  const { t } = useTranslation("space");

  return (
    <Box style={styles.container}>
      <RolePreview role={role} changes={changes} iconChange={iconChange} />
      <SettingsSection>
        <Box style={styles.field} pointerEvents={disabled ? "none" : "auto"}>
          <ChannelNameField
            label={t("roles.display.roleName")}
            required
            value={changes.name}
            onChange={(name) => onChange({ name })}
            spaceId={role.spaceId}
            enableTagSuggestions={false}
          />
        </Box>
        <RoleNameStyleRow
          changes={changes}
          disabled={disabled}
          onChange={onChange}
        />
        <SettingsToggleRow
          title={t("roles.display.overrideMemberStyle")}
          description={t("roles.display.overrideMemberStyleHint")}
          checked={changes.overrideMemberStyle}
          disabled={disabled}
          onChange={(overrideMemberStyle) => onChange({ overrideMemberStyle })}
        />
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
      <RoleIconPicker
        role={role}
        change={iconChange}
        disabled={disabled}
        onChange={onIconChange}
      />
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
