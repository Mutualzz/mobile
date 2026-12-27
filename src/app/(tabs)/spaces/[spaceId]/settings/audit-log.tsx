import { SpaceAuditLogList } from "@components/SpaceAuditLog/SpaceAuditLogList";
import { SpaceSettingsScreen } from "@components/SpaceSettings/SpaceSettingsScreen";
import {
  SettingsScroll,
  SettingsSection,
} from "@components/UserSettings/SettingsField";
import { useRequireSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { spacePageTitleKeys } from "@mutualzz/i18n";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const SpaceAuditLogSettingsPage = () => {
  const { t } = useTranslation("space");
  const { space } = useRequireSpaceSettingsAccess();
  if (!space) return null;

  return (
    <SpaceSettingsScreen
      title={t(spacePageTitleKeys["audit-log"])}
      contentStyle={{ flex: 1 }}
    >
      <SettingsScroll>
        <SettingsSection description={t("auditLog.description")}>
          <SpaceAuditLogList spaceId={space.id} />
        </SettingsSection>
      </SettingsScroll>
    </SpaceSettingsScreen>
  );
};

export default observer(SpaceAuditLogSettingsPage);
