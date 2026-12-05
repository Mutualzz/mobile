import {
  UserActionsPage,
  type UserActionsPageProps,
} from "@components/User/UserActionsPage";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheetPage } from "@hooks/useSheet";
import { useCallback } from "react";

const ENTITY_AVATAR_SIZE = 32;

export function useUserActions() {
  const { stack } = useSheetPage();

  const open = useCallback(
    (props: UserActionsPageProps) => {
      const { user, space, member } = props;
      stack(<UserActionsPage {...props} />, {
        key: `user-actions-${props.context ?? "menu"}-${space?.id ?? "global"}-${user.id}`,
        header: "entity",
        entity: {
          avatar: <UserAvatar user={user} size={ENTITY_AVATAR_SIZE} badge />,
          name: member?.displayName ?? user.displayName,
          detail: `@${user.username}`,
        },
      });
    },
    [stack],
  );

  return { open };
}
