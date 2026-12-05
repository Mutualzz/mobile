import { LinkPill } from "@components/Markdown/components/mention/LinkPill";
import { useLinkNavigation } from "@hooks/useLinkNavigation";
import { useAppStore } from "@hooks/useStores";
import type { Snowflake } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { ArticleIcon } from "phosphor-react-native";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

export const PostLink = observer(({ postId }: { postId: Snowflake }) => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const { theme } = useTheme();
  const { openPost } = useLinkNavigation();
  const author = app.linkResolver.getPostAuthor(postId);
  const isLoaded = !!author;
  const label = author
    ? t("mentions.postBy", { name: author.displayName })
    : t("mentions.post");

  useEffect(() => {
    if (app.isGatewayReady && !isLoaded) app.linkResolver.requestPost(postId);
  }, [app, app.isGatewayReady, isLoaded, postId]);

  return (
    <LinkPill accessibilityLabel={label} onOpen={() => void openPost(postId)}>
      <ArticleIcon
        weight="fill"
        size={14}
        color={String(theme.typography.colors.primary)}
      />
      <Typography level="body-sm">{label}</Typography>
    </LinkPill>
  );
});
