import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { ProfileLinkKindIcon } from "@components/Profile/widgets/blocks/ProfileLinkKindIcon";
import { spaceLinkDisplay } from "@components/Space/spaceLinks";
import type { APISpaceLink } from "@mutualzz/types";
import {
  Box,
  InputDefault,
  Switch,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import { SPACE_LINK_LIMIT } from "@mutualzz/validators";
import { PlusIcon, TrashIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { SpaceProfileField } from "./SpaceProfileField";

interface Props {
  links: APISpaceLink[];
  onChange: (links: APISpaceLink[]) => void;
  showLinks: boolean;
  onShowLinksChange: (showLinks: boolean) => void;
  disabled?: boolean;
}

export const SpaceLinksField = ({
  links,
  onChange,
  showLinks,
  onShowLinksChange,
  disabled,
}: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();

  const updateLink = (index: number, url: string) => {
    const next = [...links];
    next[index] = { url };
    onChange(next);
  };

  return (
    <SpaceProfileField
      label={t("profile.links")}
      description={t("profile.linksHint")}
      count={{ value: links.length, max: SPACE_LINK_LIMIT }}
      headerAction={
        <Switch
          checked={showLinks}
          disabled={disabled}
          accessibilityLabel={t("profile.showLinks")}
          accessibilityHint={t("profile.showLinksHint")}
          onChange={onShowLinksChange}
        />
      }
    >
      {links.map((link, index) => {
        const trimmedUrl = link.url.trim();
        const detected = spaceLinkDisplay(trimmedUrl);

        return (
          <Box key={index} gap={1}>
            <Box flexDirection="row" alignItems="center" gap={2}>
              <Box style={{ flex: 1, minWidth: 0 }}>
                <InputDefault
                  fullWidth
                  value={link.url}
                  onChangeText={(value) => updateLink(index, value)}
                  placeholder="https://"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  editable={!disabled}
                />
              </Box>
              <IconButton
                padding={8}
                size={16}
                variant="soft"
                color="danger"
                accessibilityLabel={t("profile.removeLink")}
                onPress={() => onChange(links.filter((_, i) => i !== index))}
                disabled={disabled}
              >
                <TrashIcon weight="fill" />
              </IconButton>
            </Box>
            {trimmedUrl && !detected ? (
              <Typography level="body-xs" color="danger" variant="plain">
                {t("profile.httpsOnly")}
              </Typography>
            ) : null}
            {detected ? (
              <Box flexDirection="row" alignItems="center" gap={1}>
                <ProfileLinkKindIcon
                  kind={detected.kind}
                  size={14}
                  color={theme.typography.colors.muted}
                />
                <Typography level="body-xs" textColor="muted">
                  {detected.label}
                </Typography>
              </Box>
            ) : null}
          </Box>
        );
      })}
      <Box flexDirection="row">
        <Button
          size="sm"
          variant="soft"
          color="neutral"
          startDecorator={<PlusIcon size={16} weight="bold" />}
          onPress={() => onChange([...links, { url: "" }])}
          disabled={disabled || links.length >= SPACE_LINK_LIMIT}
        >
          {t("profile.addLink")}
        </Button>
      </Box>
    </SpaceProfileField>
  );
};
