import { useChannelNotificationPage } from "@components/Channel/ChannelNotificationPage";
import { GroupDMIcon } from "@components/DMChannel/DMChannelIcon";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { useMutation } from "@tanstack/react-query";
import { dmChannelTitle } from "@utils/dmChannelTitle";
import { observer } from "mobx-react-lite";
import {
  BellIcon,
  CameraIcon,
  CheckCircleIcon,
  GearIcon,
  SignOutIcon,
  TrashIcon,
  XIcon,
} from "phosphor-react-native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleSheet, View } from "react-native";
import ImagePicker from "react-native-image-crop-picker";

const ENTITY_ICON_SIZE = 32;
const EDIT_ICON_SIZE = 72;

const GroupDMEditPage = observer(({ channel }: { channel: Channel }) => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const page = useSheetPage();
  const { theme } = useTheme();
  const [name, setName] = useState(channel.name ?? "");
  const [newIcon, setNewIcon] = useState<{ uri: string; mime: string } | null>(
    null,
  );
  const [clearIcon, setClearIcon] = useState(false);
  const [rounded, setRounded] = useState(channel.flags.has("RoundedIcon"));

  const hasChanges =
    name.trim() !== (channel.name ?? "") ||
    !!newIcon ||
    clearIcon ||
    rounded !== channel.flags.has("RoundedIcon");

  const { mutate: save, isPending } = useMutation({
    mutationKey: ["update-group-dm", channel.id],
    mutationFn: () => {
      const formData = new FormData();
      if (name.trim()) formData.append("name", name.trim());
      if (newIcon) {
        formData.append("icon", {
          uri: newIcon.uri,
          type: newIcon.mime,
          name: "group-icon.png",
        } as unknown as Blob);
      }
      if (clearIcon) formData.append("removeIcon", "true");
      formData.append("rounded", rounded ? "true" : "false");
      return app.channels.updateGroupDM(channel.id, formData);
    },
    onSuccess: () => page.pop(),
  });

  const pickIcon = () => {
    ImagePicker.openPicker({ mediaType: "photo", cropping: true })
      .then((image) => {
        setNewIcon({ uri: image.path, mime: image.mime ?? "image/png" });
        setClearIcon(false);
      })
      .catch(() => undefined)
      .finally(() => void ImagePicker.clean());
  };

  const removeIcon = () => {
    if (newIcon) {
      setNewIcon(null);
      return;
    }
    setClearIcon(true);
  };

  const previewUri =
    newIcon?.uri ?? (!clearIcon ? (channel.iconUrl ?? null) : null);
  const previewRadius = rounded ? EDIT_ICON_SIZE / 2 : EDIT_ICON_SIZE / 4;

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={t("groupDm.manage.saveChanges")}
          pending={isPending}
          disabled={!hasChanges}
          onPress={() => save()}
        />
      }
    >
      <View style={styles.form}>
        <View style={styles.iconSlot}>
          <Pressable
            onPress={pickIcon}
            accessibilityRole="button"
            accessibilityLabel={t("groupDm.manage.changeIcon")}
          >
            {previewUri ? (
              <Image
                source={{ uri: previewUri }}
                style={{
                  width: EDIT_ICON_SIZE,
                  height: EDIT_ICON_SIZE,
                  borderRadius: previewRadius,
                }}
              />
            ) : (
              <View
                style={[
                  styles.iconPlaceholder,
                  { borderColor: theme.colors.neutral },
                ]}
              >
                <CameraIcon size={18} color={theme.typography.colors.muted} />
                <Typography level="body-xs" textColor="muted">
                  {t("groupDm.manage.icon")}
                </Typography>
              </View>
            )}
          </Pressable>
          {previewUri ? (
            <Pressable
              onPress={removeIcon}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("groupDm.manage.removeIcon")}
              style={[
                styles.removeBadge,
                { backgroundColor: theme.colors.danger },
              ]}
            >
              <XIcon size={12} weight="bold" color="#fff" />
            </Pressable>
          ) : null}
        </View>
        <SheetSections>
          <SheetSection>
            <SheetRow
              label={t("groupDm.manage.changeIcon")}
              icon={CameraIcon}
              onPress={pickIcon}
            />
            {newIcon ? (
              <SheetRow
                label={t("groupDm.manage.round")}
                switchValue={rounded}
                onPress={() => setRounded((previous) => !previous)}
              />
            ) : null}
          </SheetSection>
        </SheetSections>
        <SheetField
          label={t("groupDm.manage.groupName")}
          value={name}
          onChangeText={setName}
          autoCapitalize="sentences"
          placeholder={t("groupDm.namePlaceholder")}
        />
      </View>
    </SheetPage>
  );
});

const GroupDMActionsPage = observer(({ channel }: { channel: Channel }) => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const page = useSheetPage();
  const { navigate } = useAppNavigation();
  const openNotifications = useChannelNotificationPage();
  const readState = app.readStates.get(channel.id);
  const isOwner = !!channel.ownerId && channel.ownerId === app.account?.id;
  const { t: tCommon } = useTranslation("common");
  const title = dmChannelTitle(channel, t, tCommon);

  const afterRemoval = async () => {
    await page.close();
    navigate("/@me", { replace: true });
  };

  const { mutate: leaveGroup, isPending: leaving } = useMutation({
    mutationKey: ["leave-group-dm", channel.id],
    mutationFn: () => app.channels.leaveGroupDM(channel.id),
    onSuccess: afterRemoval,
  });

  const { mutate: deleteGroup, isPending: deleting } = useMutation({
    mutationKey: ["delete-group-dm", channel.id],
    mutationFn: () => app.channels.deleteGroupDM(channel.id),
    onSuccess: afterRemoval,
  });

  const pending = leaving || deleting;

  const markAsRead = () => {
    void readState?.ack();
    void page.close();
  };

  const openEdit = () =>
    page.push(<GroupDMEditPage channel={channel} />, {
      key: `group-dm-edit-${channel.id}`,
      title: t("groupDm.manage.title"),
    });

  return (
    <SheetPage>
      <SheetSections>
        {readState ? (
          <SheetSection>
            <SheetRow
              label={t("contextMenu.markAsRead")}
              icon={CheckCircleIcon}
              disabled={!readState.isUnread}
              onPress={markAsRead}
            />
            <SheetRow
              label={t("contextMenu.notificationSettings")}
              icon={BellIcon}
              caret
              onPress={() => openNotifications(channel.id, title)}
            />
          </SheetSection>
        ) : null}
        <SheetSection>
          {isOwner ? (
            <SheetRow
              label={t("contextMenu.editGroup")}
              icon={GearIcon}
              caret
              onPress={openEdit}
            />
          ) : null}
          <SheetRow
            label={t("contextMenu.leaveGroup")}
            icon={SignOutIcon}
            disabled={pending}
            onPress={() => leaveGroup()}
          />
          {isOwner ? (
            <SheetRow
              label={t("contextMenu.deleteGroup")}
              icon={TrashIcon}
              danger
              disabled={pending}
              onPress={() => deleteGroup()}
            />
          ) : null}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
});

export function useGroupDMActions() {
  const { push } = useSheetPage();
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");

  return useCallback(
    (channel: Channel) =>
      push(<GroupDMActionsPage channel={channel} />, {
        key: `group-dm-actions-${channel.id}`,
        header: "entity",
        entity: {
          avatar: <GroupDMIcon channel={channel} size={ENTITY_ICON_SIZE} />,
          name: dmChannelTitle(channel, t, tCommon),
          detail: t("groupDm.membersCount", {
            value: channel.dmRecipientsList.length,
          }),
        },
      }),
    [push, t, tCommon],
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
  iconSlot: {
    alignSelf: "center",
    position: "relative",
  },
  iconPlaceholder: {
    width: EDIT_ICON_SIZE,
    height: EDIT_ICON_SIZE,
    borderRadius: EDIT_ICON_SIZE / 2,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  removeBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
});
