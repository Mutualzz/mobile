import { CallRingingAvatar } from "@components/Call/CallRingingAvatar";
import { IconButton } from "@components/IconButton";
import { useSheet } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { dynamicElevation } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { usePathname, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { PhoneIcon, PhoneSlashIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { Keyboard, Modal, Platform, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FullWindowOverlay } from "react-native-screens";
import {
  resolveNameStyle,
  UserDisplayName,
} from "@components/User/UserDisplayName";
import { requestDMCallSheet } from "@components/DMChannel/dmCallSheetRequest";

export const IncomingCallOverlay = observer(() => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { close: closeSheets } = useSheet();
  const [hiddenCallId, setHiddenCallId] = useState<string | null>(null);

  const channelId = app.calls.getIncomingRingingChannelId();

  useEffect(() => {
    if (!channelId) return;
    app.sounds.unlock();
  }, [app, channelId]);

  const viewingCallChannel =
    pathname.startsWith("/@me") &&
    app.mode === "@me" &&
    app.chatPanels["@me"] === "chat" &&
    app.channels.activeId === channelId;
  const call = channelId ? app.calls.getCall(channelId) : undefined;
  const shownCallId =
    channelId &&
    !viewingCallChannel &&
    call &&
    call.status !== "ended" &&
    hiddenCallId !== String(call.id)
      ? String(call.id)
      : null;

  useEffect(() => {
    if (!shownCallId) return;
    Keyboard.dismiss();
  }, [shownCallId]);

  if (!channelId || !call || !shownCallId) return null;

  const initiator = app.users.get(String(call.initiatorId));
  const callChannel = app.channels.get(channelId);
  const groupName = callChannel?.isGroupDM ? callChannel.name : null;

  const decline = () => {
    void app.calls.decline(channelId);
  };

  const accept = () => {
    requestDMCallSheet(String(channelId));
    void app.calls.accept(channelId);
    void closeSheets();
    app.setDMDrawerOpen(false);
    router.replace(`/@me/${channelId}`);
  };

  const ringingScreen = (
    <View
      style={{
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.72)",
        justifyContent: "center",
        alignItems: "center",
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingHorizontal: 24,
      }}
    >
      <Box
        style={{
          width: "100%",
          maxWidth: 360,
          borderRadius: 16,
          paddingTop: 32,
          paddingBottom: 28,
          paddingHorizontal: 28,
          alignItems: "center",
          gap: 20,
          backgroundColor: dynamicElevation(theme.colors.surface, 4),
        }}
      >
        <CallRingingAvatar user={initiator} size={112} pulsing dimmed />
        <Box style={{ alignItems: "center", gap: 4 }}>
          <UserDisplayName
            userId={initiator?.id}
            nameStyle={resolveNameStyle(null, initiator)}
            level="title-lg"
            textColor="primary"
            style={{ fontWeight: "700", textAlign: "center" }}
          >
            {initiator?.displayName ?? t("deletedUser")}
          </UserDisplayName>
          <Typography level="body-md" textColor="secondary">
            {groupName
              ? `${t("call.incoming")} · ${groupName}`
              : t("call.incoming")}
          </Typography>
        </Box>
        <Box
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            justifyContent: "center",
            gap: 40,
            paddingTop: 8,
          }}
        >
          <Box style={{ alignItems: "center", gap: 8 }}>
            <IconButton
              padding={16}
              color="danger"
              variant="solid"
              accessibilityLabel={t("call.decline")}
              onPress={decline}
              style={{
                width: 56,
                height: 56,
                borderRadius: 999,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: theme.colors.danger,
              }}
            >
              <PhoneSlashIcon size={26} weight="fill" color="#fff" />
            </IconButton>
            <Typography level="label-sm" textColor="secondary">
              {t("call.decline")}
            </Typography>
          </Box>
          <Box style={{ alignItems: "center", gap: 8 }}>
            <IconButton
              padding={16}
              color="success"
              variant="solid"
              accessibilityLabel={t("call.accept")}
              onPress={accept}
              style={{
                width: 56,
                height: 56,
                borderRadius: 999,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: theme.colors.success,
              }}
            >
              <PhoneIcon size={26} weight="fill" color="#fff" />
            </IconButton>
            <Typography level="label-sm" textColor="secondary">
              {t("call.accept")}
            </Typography>
          </Box>
        </Box>
      </Box>
    </View>
  );

  if (Platform.OS === "ios") {
    return <FullWindowOverlay>{ringingScreen}</FullWindowOverlay>;
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => setHiddenCallId(String(call.id))}
    >
      {ringingScreen}
    </Modal>
  );
});
