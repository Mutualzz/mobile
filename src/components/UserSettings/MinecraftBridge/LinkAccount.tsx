import type { BridgeDetail, MinecraftLink } from "@app-types/bridge";
import { Button } from "@components/Button";
import { MinecraftAvatar } from "@components/Minecraft/MinecraftAvatar";
import { Box, Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { useBridgeSheets } from "./BridgePages";

export const AccountLinkRow = observer(
  ({
    spaceId,
    bridge,
    link,
  }: {
    spaceId: string;
    bridge: BridgeDetail;
    link?: MinecraftLink | null;
  }) => {
    const { t } = useTranslation("settings");
    const { openLinkAccount, openUnlinkMinecraft } = useBridgeSheets();

    const openLink = () => openLinkAccount(spaceId, bridge.id);

    const openUnlink = (current: MinecraftLink) => openUnlinkMinecraft(current);

    return (
      <Box style={{ gap: 6 }}>
        <Typography level="body-sm" weight="bold">
          {t("minecraftBridge.yourAccount")}
        </Typography>
        <Box style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Box
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              minWidth: 0,
            }}
          >
            {link ? (
              <>
                <MinecraftAvatar
                  uuid={link.minecraftUuid}
                  name={link.minecraftName}
                  size="sm"
                />
                <Typography level="body-sm" truncate="single">
                  {link.minecraftName}
                </Typography>
              </>
            ) : (
              <Typography level="body-sm" textColor="muted">
                {t("minecraftBridge.notLinked")}
                {!bridge.hubConnected &&
                  ` · ${t("minecraftBridge.hubDisconnected")}`}
              </Typography>
            )}
          </Box>
          {link ? (
            <Button
              size="sm"
              variant="soft"
              color="danger"
              onPress={() => openUnlink(link)}
            >
              {t("minecraftBridge.unlink")}
            </Button>
          ) : (
            <Button
              size="sm"
              variant="soft"
              disabled={!bridge.hubConnected}
              onPress={openLink}
            >
              {t("minecraftBridge.linkAccount")}
            </Button>
          )}
        </Box>
      </Box>
    );
  },
);
