import { useChangelog } from "@components/Changelog/useChangelog";
import { LinkPill } from "@components/Markdown/components/mention/LinkPill";
import { useLinkNavigation } from "@hooks/useLinkNavigation";
import type { Snowflake } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { SparkleIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

export const ChangelogLink = ({ changelogId }: { changelogId: Snowflake }) => {
  const { t } = useTranslation("chat");
  const { theme } = useTheme();
  const { openChangelog } = useLinkNavigation();
  const { data: changelog } = useChangelog(changelogId);
  const label = changelog?.title ?? t("mentions.changelog");

  return (
    <LinkPill
      accessibilityLabel={label}
      onOpen={() => void openChangelog(changelogId)}
    >
      <SparkleIcon
        weight="fill"
        size={14}
        color={String(theme.typography.colors.primary)}
      />
      <Typography level="body-sm">{label}</Typography>
    </LinkPill>
  );
};
