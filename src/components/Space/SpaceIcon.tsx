import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import type { APISpacePartial } from "@mutualzz/types";
import { resolveSize, type Size } from "@mutualzz/ui-core";
import {
  Avatar,
  type AvatarProps,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import { Space } from "@stores/objects/Space";
import { asAcronym } from "@utils/index";
import { observer } from "mobx-react-lite";
import { QuestionMarkIcon } from "phosphor-react-native";

interface Props extends AvatarProps {
  space?: Space | APISpacePartial | null;
  selected?: boolean;
}

const baseSizeMap: Record<Size, number> = {
  sm: 32,
  md: 40,
  lg: 56,
};

export const SpaceIcon = observer(
  ({ space, selected, size = 36, ...props }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const resolvedSize = resolveSize(theme, size, baseSizeMap);
    const shape = selected ? 15 : 10;

    if (space) {
      const iconUrl = Space.constructIconUrl(
        space.id,
        space.icon?.startsWith("a_"),
        space.icon,
      );
      return (
        <Avatar
          size={resolvedSize}
          src={iconUrl ?? undefined}
          variant={iconUrl ? "plain" : "outlined"}
          color="primary"
          elevation={5}
          shape={shape}
          {...props}
        >
          <Typography level="body-sm">{asAcronym(space.name)}</Typography>
        </Avatar>
      );
    }

    return (
      <Paper
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        style={{
          borderRadius: shape,
          width: resolvedSize,
          height: resolvedSize,
        }}
      >
        <Avatar
          size={resolvedSize}
          variant="plain"
          color="neutral"
          shape={shape}
          {...props}
        >
          <QuestionMarkIcon />
        </Avatar>
      </Paper>
    );
  },
);
