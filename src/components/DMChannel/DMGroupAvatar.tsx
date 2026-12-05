import { UserAvatar } from "@components/User/UserAvatar";
import type { User } from "@stores/objects/User";
import { observer } from "mobx-react-lite";
import { View } from "react-native";

const DEFAULT_SIZE = 36;

const AVATAR_LAYOUTS: Record<
  number,
  { left: number; top: number; size: number }[]
> = {
  2: [
    { left: 0, top: 0, size: 0.72 },
    { left: 0.28, top: 0.28, size: 0.72 },
  ],
  3: [
    { left: 0.2, top: 0, size: 0.58 },
    { left: 0, top: 0.42, size: 0.58 },
    { left: 0.42, top: 0.42, size: 0.58 },
  ],
  4: [
    { left: 0.03, top: 0.03, size: 0.46 },
    { left: 0.51, top: 0.03, size: 0.46 },
    { left: 0.03, top: 0.51, size: 0.46 },
    { left: 0.51, top: 0.51, size: 0.46 },
  ],
};

export const DMGroupAvatar = observer(
  ({ users, size = DEFAULT_SIZE }: { users: User[]; size?: number }) => {
    const shown = users.slice(0, 4);

    if (shown.length <= 1)
      return <UserAvatar user={shown[0] ?? null} size={size} />;

    const layout = AVATAR_LAYOUTS[shown.length];

    return (
      <View
        style={{
          width: size,
          height: size,
          position: "relative",
          overflow: "hidden",
        }}
      >
        {shown.map((user, index) => {
          const item = layout[index];
          return (
            <View
              key={user.id}
              style={{
                position: "absolute",
                left: item.left * size,
                top: item.top * size,
              }}
            >
              <UserAvatar user={user} size={Math.round(item.size * size)} />
            </View>
          );
        })}
      </View>
    );
  },
);
