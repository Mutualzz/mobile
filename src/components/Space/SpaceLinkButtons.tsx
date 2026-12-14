import { IconButton } from "@components/IconButton";
import { ProfileLinkKindIcon } from "@components/Profile/widgets/blocks/ProfileLinkKindIcon";
import { useAppStore } from "@hooks/useStores";
import type { APISpaceLink } from "@mutualzz/types";
import { Box, useTheme } from "@mutualzz/ui-native";
import { openExternalLink } from "@utils/openExternalLink";
import { observer } from "mobx-react-lite";
import { spaceLinkDisplays } from "./spaceLinks";

interface Props {
  links: APISpaceLink[];
}

export const SpaceLinkButtons = observer(({ links }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const displays = spaceLinkDisplays(links);
  if (displays.length === 0) return null;

  return (
    <Box flexDirection="row" flexWrap="wrap" gap={1}>
      {displays.map((display) => (
        <IconButton
          key={display.url}
          padding={8}
          size={16}
          variant="soft"
          color="neutral"
          accessibilityLabel={display.label}
          onPress={() => void openExternalLink(app, display.url)}
          style={{ borderRadius: 9999 }}
        >
          <ProfileLinkKindIcon
            kind={display.kind}
            size={16}
            color={theme.typography.colors.primary}
          />
        </IconButton>
      ))}
    </Box>
  );
});
