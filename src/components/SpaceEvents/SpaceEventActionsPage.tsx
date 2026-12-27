import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  type APISpaceEventForUser,
  type HttpException,
  SpaceEventStatus,
} from "@mutualzz/types";
import type { Space } from "@stores/objects/Space";
import { buildSpaceEventUrl } from "@utils/appUrl";
import * as Clipboard from "expo-clipboard";
import { observer } from "mobx-react-lite";
import {
  LinkIcon,
  PencilSimpleIcon,
  PlayIcon,
  StopIcon,
  TrashIcon,
  XCircleIcon,
} from "phosphor-react-native";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useSpaceEventEditorPage } from "./SpaceEventEditorPage";
import {
  canManageSpaceEvent,
  canStartSpaceEventByHand,
  isSpaceEventLive,
} from "./spaceEvents.utils";
import { useDeleteSpaceEvent, useSetSpaceEventStatus } from "./useSpaceEvents";

interface Props {
  space: Space;
  event: APISpaceEventForUser;
}

const SpaceEventCancelPage = ({ space, event }: Props) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t } = useTranslation("space");
  const { mutate: setStatus, isPending } = useSetSpaceEventStatus(space.id);

  return (
    <SheetConfirmPage
      description={
        event.recurrence
          ? t("events.cancelRepeatingBody", { name: event.name })
          : t("events.cancelBody", { name: event.name })
      }
      confirmLabel={t("events.cancel")}
      pending={isPending}
      onConfirm={() =>
        setStatus(
          { eventId: event.id, status: SpaceEventStatus.Canceled },
          {
            onSuccess: () => void page.closeAll(),
            onError: (error) =>
              app.toasts.error(
                (error as HttpException).message || t("events.actionFailed"),
              ),
          },
        )
      }
    />
  );
};

const SpaceEventDeletePage = ({ space, event }: Props) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t } = useTranslation("space");
  const { mutate: deleteEvent, isPending } = useDeleteSpaceEvent(space.id);

  return (
    <SheetConfirmPage
      description={t("events.deleteBody", { name: event.name })}
      confirmLabel={t("events.delete")}
      pending={isPending}
      onConfirm={() =>
        deleteEvent(event.id, {
          onSuccess: () => void page.closeAll(),
          onError: (error) =>
            app.toasts.error(
              (error as HttpException).message || t("events.actionFailed"),
            ),
        })
      }
    />
  );
};

const SpaceEventActionsPage = observer(({ space, event }: Props) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t } = useTranslation("space");
  const openEditor = useSpaceEventEditorPage();
  const canManage = canManageSpaceEvent(space, space.members.me, event);
  const { mutate: setStatus } = useSetSpaceEventStatus(space.id);

  const changeStatus = (status: SpaceEventStatus) => {
    void page.close();
    setStatus(
      { eventId: event.id, status },
      {
        onError: (error) =>
          app.toasts.error(
            (error as HttpException).message || t("events.actionFailed"),
          ),
      },
    );
  };

  const copyLink = async () => {
    await Clipboard.setStringAsync(buildSpaceEventUrl(space.id, event.id));
    app.toasts.success(t("events.linkCopied"));
    void page.close();
  };

  return (
    <SheetPage>
      <SheetSection>
        {canManage ? (
          <SheetRow
            label={t("events.edit")}
            icon={PencilSimpleIcon}
            onPress={() => openEditor(space, event)}
          />
        ) : null}
        {canManage && canStartSpaceEventByHand(event) ? (
          <SheetRow
            label={t("events.start")}
            icon={PlayIcon}
            onPress={() => changeStatus(SpaceEventStatus.Active)}
          />
        ) : null}
        {canManage && isSpaceEventLive(event) ? (
          <SheetRow
            label={t("events.end")}
            icon={StopIcon}
            onPress={() => changeStatus(SpaceEventStatus.Completed)}
          />
        ) : null}
        <SheetRow
          label={t("events.copyLink")}
          icon={LinkIcon}
          iconWeight="bold"
          onPress={() => void copyLink()}
        />
      </SheetSection>
      {canManage ? (
        <SheetSection>
          {event.status === SpaceEventStatus.Scheduled ? (
            <SheetRow
              label={t("events.cancel")}
              icon={XCircleIcon}
              danger
              onPress={() =>
                page.push(
                  <SpaceEventCancelPage space={space} event={event} />,
                  {
                    key: `space-event-cancel-${event.id}`,
                    title: t("events.cancelTitle"),
                  },
                )
              }
            />
          ) : null}
          <SheetRow
            label={t("events.delete")}
            icon={TrashIcon}
            danger
            onPress={() =>
              page.push(<SpaceEventDeletePage space={space} event={event} />, {
                key: `space-event-delete-${event.id}`,
                title: t("events.delete"),
              })
            }
          />
        </SheetSection>
      ) : null}
    </SheetPage>
  );
});

export function useSpaceEventActionsPage() {
  const { push } = useSheetPage();

  return useCallback(
    (space: Space, event: APISpaceEventForUser) =>
      push(<SpaceEventActionsPage space={space} event={event} />, {
        key: `space-event-actions-${event.id}`,
        header: "entity",
        entity: { name: event.name },
      }),
    [push],
  );
}
