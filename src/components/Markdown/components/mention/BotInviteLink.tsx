import { LinkPill } from "@components/Markdown/components/mention/LinkPill";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useBotInstall } from "@hooks/useBotInstall";
import { useLinkNavigation } from "@hooks/useLinkNavigation";
import { useSheet } from "@hooks/useSheet";
import {
  BitField,
  type PermissionFlag,
  permissionFlags,
} from "@mutualzz/bitfield";
import { ApplicationIntegrationType } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import type { BotInvite, BotInviteSearch } from "@utils/botInvite";
import { permissionLabel } from "@utils/permissionLabels";
import { observer } from "mobx-react-lite";
import { RobotIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

const INSTALL_STALE_MS = 60_000;

const BotPermissionsPage = ({ flags }: { flags: PermissionFlag[] }) => {
  const { t } = useTranslation("space");

  return (
    <SheetPage>
      {flags.length > 0 ? (
        <SheetSection label={t("addBot.permissions")}>
          {flags.map((flag) => (
            <SheetRow key={flag} label={permissionLabel(flag, t)} />
          ))}
        </SheetSection>
      ) : (
        <Typography level="body-sm" textColor="muted">
          {t("addBot.noPermissions")}
        </Typography>
      )}
    </SheetPage>
  );
};

const UserInstallPage = () => {
  const { t } = useTranslation("space");

  return (
    <SheetPage>
      <Typography level="body-sm">{t("addBot.userHint")}</Typography>
    </SheetPage>
  );
};

interface Props {
  invite: BotInvite;
  search: BotInviteSearch;
}

export const BotInviteLink = observer(({ invite, search }: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const { show } = useSheet();
  const { openBotInvite } = useLinkNavigation();
  const { data: install } = useBotInstall(invite.applicationId, {
    staleTime: INSTALL_STALE_MS,
  });
  const label =
    install?.bot.globalName ?? install?.application.name ?? t("addBot.add");
  const permissions = invite.permissions ?? install?.defaultPermissions;

  const isUserInstall =
    invite.integrationType === ApplicationIntegrationType.UserInstall ||
    (!!install &&
      !install.integrationTypes.includes(
        ApplicationIntegrationType.SpaceInstall,
      ));

  const showDetails =
    !isUserInstall && permissions === undefined
      ? undefined
      : () =>
          show(
            isUserInstall ? (
              <UserInstallPage />
            ) : (
              <BotPermissionsPage
                flags={BitField.fromString(
                  permissionFlags,
                  permissions ?? "0",
                ).toArray()}
              />
            ),
            { key: `bot-invite-${invite.applicationId}`, title: label },
          );

  return (
    <LinkPill
      accessibilityLabel={label}
      onOpen={() => void openBotInvite(search)}
      onLongPress={showDetails}
    >
      {install ? <UserAvatar user={install.bot} size={16} /> : null}
      <Typography level="body-sm">{label}</Typography>
      <RobotIcon
        size={14}
        weight="fill"
        color={theme.typography.colors.primary}
      />
    </LinkPill>
  );
});
