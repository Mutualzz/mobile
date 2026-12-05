import { UserProfileSheet } from "@components/Profile/UserProfileSheet";
import { useSheet } from "@hooks/useSheet";
import type { AccountStore } from "@stores/Account.store";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { User } from "@stores/objects/User";
import { useCallback } from "react";

export function useOpenUserProfile() {
  const { show } = useSheet();

  return useCallback(
    (user: User | AccountStore, member?: SpaceMember, accountMenu = false) => {
      show(
        <UserProfileSheet
          user={user}
          member={member}
          accountMenu={accountMenu}
        />,
        {
          key: `user-profile-${user.id}`,
          header: "hero",
          size: "large",
        },
      );
    },
    [show],
  );
}
