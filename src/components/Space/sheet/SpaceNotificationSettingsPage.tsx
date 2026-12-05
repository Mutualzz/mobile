import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { SPACE_MUTE_DURATIONS } from "@components/Space/sheet/spaceMuteDurations";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  DEFAULT_NOTIFICATION_LEVEL,
  isNotificationMuteActive,
  NotificationLevel,
} from "@mutualzz/types";
import type { PatchSpaceNotificationSettings } from "@mutualzz/validators";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { BellIcon } from "phosphor-react-native";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

const LEVEL_ROWS = [
  { level: NotificationLevel.All, labelKey: "contextMenu.notificationAll" },
  {
    level: NotificationLevel.Mentions,
    labelKey: "contextMenu.notificationMentions",
  },
  {
    level: NotificationLevel.Nothing,
    labelKey: "contextMenu.notificationNothing",
  },
] as const;

function usePatchSpaceNotifications(space: Space) {
  const app = useAppStore();

  return useCallback(
    (body: PatchSpaceNotificationSettings) => {
      void app.spaceNotifications.patch(space.id, body);
    },
    [app.spaceNotifications, space.id],
  );
}

const SpaceMuteDurationPage = ({ space }: { space: Space }) => {
  const { t } = useTranslation("chat");
  const page = useSheetPage();
  const patchSpaceNotifications = usePatchSpaceNotifications(space);

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {SPACE_MUTE_DURATIONS.map(({ duration, labelKey }) => (
            <SheetRow
              key={duration}
              label={t(labelKey)}
              onPress={() => {
                patchSpaceNotifications({ muteDuration: duration });
                page.pop();
              }}
            />
          ))}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

const SpaceNotificationSettingsPage = observer(
  ({ space }: { space: Space }) => {
    const { t } = useTranslation("chat");
    const app = useAppStore();
    const page = useSheetPage();
    const patchSpaceNotifications = usePatchSpaceNotifications(space);
    const spaceSettings = app.spaceNotifications.get(space.id);
    const level = spaceSettings?.level ?? DEFAULT_NOTIFICATION_LEVEL;
    const isMuted = isNotificationMuteActive(spaceSettings?.mutedUntil);

    const openMuteDuration = () =>
      page.push(<SpaceMuteDurationPage space={space} />, {
        key: `space-mute-duration-${space.id}`,
        title: t("contextMenu.muteSpace"),
        subtitle: space.name,
      });

    return (
      <SheetPage>
        <SheetSections>
          <SheetSection>
            {isMuted ? (
              <SheetRow
                label={t("contextMenu.unmuteSpace")}
                icon={BellIcon}
                onPress={() => patchSpaceNotifications({ muteDuration: "off" })}
              />
            ) : (
              <SheetRow
                label={t("contextMenu.muteSpace")}
                caret
                onPress={openMuteDuration}
              />
            )}
          </SheetSection>
          <SheetSection>
            {LEVEL_ROWS.map((row) => (
              <SheetRow
                key={row.level}
                label={t(row.labelKey)}
                selectionRole="radio"
                checked={level === row.level}
                onPress={() => patchSpaceNotifications({ level: row.level })}
              />
            ))}
          </SheetSection>
          <SheetSection>
            <SheetRow
              label={t("contextMenu.suppressEveryone")}
              switchValue={spaceSettings?.suppressEveryone ?? false}
              onPress={() =>
                patchSpaceNotifications({
                  suppressEveryone: !(spaceSettings?.suppressEveryone ?? false),
                })
              }
            />
            <SheetRow
              label={t("contextMenu.suppressRoles")}
              switchValue={spaceSettings?.suppressRoles ?? false}
              onPress={() =>
                patchSpaceNotifications({
                  suppressRoles: !(spaceSettings?.suppressRoles ?? false),
                })
              }
            />
          </SheetSection>
        </SheetSections>
      </SheetPage>
    );
  },
);

export function useSpaceNotificationSettingsPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("chat");

  return useCallback(
    (space: Space) =>
      push(<SpaceNotificationSettingsPage space={space} />, {
        key: `space-notifications-${space.id}`,
        title: t("contextMenu.notificationSettings"),
        subtitle: space.name,
      }),
    [push, t],
  );
}
