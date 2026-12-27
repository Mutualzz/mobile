import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { useAppStore } from "@hooks/useStores";
import {
  type APISpaceEventForUser,
  type HttpException,
  SpaceEventStatus,
} from "@mutualzz/types";
import { useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import {
  CheckIcon,
  DotsThreeIcon,
  PlayIcon,
  StarIcon,
  StopIcon,
} from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { useSpaceEventActionsPage } from "./SpaceEventActionsPage";
import {
  canManageSpaceEvent,
  canStartSpaceEventByHand,
  isSpaceEventLive,
} from "./spaceEvents.utils";
import {
  useSetSpaceEventStatus,
  useToggleSpaceEventInterest,
} from "./useSpaceEvents";

const ACTION_ICON_SIZE = 14;

interface Props {
  space: Space;
  event: APISpaceEventForUser;
}

export const SpaceEventActions = observer(({ space, event }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("space");
  const openActions = useSpaceEventActionsPage();
  const canManage = canManageSpaceEvent(space, space.members.me, event);
  const { mutate: toggleInterest, isPending: toggling } =
    useToggleSpaceEventInterest(space.id);
  const { mutate: setStatus, isPending: changingStatus } =
    useSetSpaceEventStatus(space.id);

  const onError = (error: unknown) =>
    app.toasts.error(
      (error as HttpException).message || t("events.actionFailed"),
    );

  return (
    <>
      {canManage && canStartSpaceEventByHand(event) ? (
        <Button
          color="success"
          variant="soft"
          size="sm"
          startDecorator={
            <PlayIcon
              size={ACTION_ICON_SIZE}
              weight="fill"
              color={theme.colors.success}
            />
          }
          loading={changingStatus}
          onPress={() =>
            setStatus(
              { eventId: event.id, status: SpaceEventStatus.Active },
              { onError },
            )
          }
        >
          {t("events.start")}
        </Button>
      ) : null}
      {canManage && isSpaceEventLive(event) ? (
        <Button
          color="danger"
          variant="soft"
          size="sm"
          startDecorator={
            <StopIcon
              size={ACTION_ICON_SIZE}
              weight="fill"
              color={theme.colors.danger}
            />
          }
          loading={changingStatus}
          onPress={() =>
            setStatus(
              { eventId: event.id, status: SpaceEventStatus.Completed },
              { onError },
            )
          }
        >
          {t("events.end")}
        </Button>
      ) : null}
      <Button
        color={event.interested ? "primary" : "neutral"}
        variant={event.interested ? "solid" : "soft"}
        size="sm"
        accessibilityState={{ selected: event.interested }}
        startDecorator={
          event.interested ? (
            <CheckIcon
              size={ACTION_ICON_SIZE}
              weight="bold"
              color={theme.typography.colors.primary}
            />
          ) : (
            <StarIcon
              size={ACTION_ICON_SIZE}
              weight="fill"
              color={theme.typography.colors.primary}
            />
          )
        }
        disabled={toggling}
        onPress={() =>
          toggleInterest(
            { eventId: event.id, interested: !event.interested },
            { onError },
          )
        }
      >
        {t("events.interested")}
      </Button>
      <IconButton
        size="sm"
        accessibilityLabel={t("events.more")}
        onPress={() => openActions(space, event)}
      >
        <DotsThreeIcon weight="bold" color={theme.typography.colors.primary} />
      </IconButton>
    </>
  );
});
