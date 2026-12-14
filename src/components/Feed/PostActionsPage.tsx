import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useConfirmDelete } from "@hooks/useConfirmDelete";
import { useReport } from "@hooks/useReport";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { calendarStrings } from "@mutualzz/client";
import type { Post } from "@stores/objects/Post";
import { buildPostUrl } from "@utils/appUrl";
import dayjs from "dayjs";
import * as Clipboard from "expo-clipboard";
import { observer } from "mobx-react-lite";
import {
  CopyIcon,
  FlagIcon,
  LinkIcon,
  TrashIcon,
  WarningCircleIcon,
} from "phosphor-react-native";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

const PostActionsPage = observer(({ post }: { post: Post }) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { open: openReport } = useReport();
  const confirmDelete = useConfirmDelete();
  const { t } = useTranslation("chat");
  const { t: tSpace } = useTranslation("space");
  const isOwnPost = post.authorId === app.account?.id;
  const canToggleNsfw =
    isOwnPost &&
    !post.nsfwDetected &&
    (post.nsfw || !!app.settings?.nsfwEnabled);

  const copyContent = async () => {
    if (!post.content) return;
    await Clipboard.setStringAsync(post.content);
    await page.close();
  };

  const copyLink = async () => {
    await Clipboard.setStringAsync(buildPostUrl(post.id));
    await page.close();
    app.toasts.success(tSpace("invites.copiedToClipboard"));
  };

  const toggleNsfw = async () => {
    await page.close();
    try {
      await post.setNsfw(!post.nsfw);
    } catch (error) {
      app.toasts.error(error instanceof Error ? error.message : String(error));
    }
  };

  const deletePost = async () => {
    await page.close();
    await confirmDelete({
      title: t("feed.actions.deletePost"),
      description: t("feed.deletePostConfirm"),
      onConfirm: () => post.delete(),
    });
  };

  const report = () =>
    openReport({
      targetType: "post",
      targetId: post.id,
      contentLabel: t("feed.report.thisPost"),
    });

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {post.content ? (
            <SheetRow
              label={t("actions.copyText")}
              icon={CopyIcon}
              onPress={() => void copyContent()}
            />
          ) : null}
          <SheetRow
            label={t("contextMenu.copyLink")}
            icon={LinkIcon}
            onPress={() => void copyLink()}
          />
        </SheetSection>
        {canToggleNsfw ? (
          <SheetSection>
            <SheetRow
              label={
                post.nsfw
                  ? t("feed.actions.unmarkNsfw")
                  : t("feed.actions.markNsfw")
              }
              icon={WarningCircleIcon}
              onPress={() => void toggleNsfw()}
            />
          </SheetSection>
        ) : null}
        <SheetSection>
          {isOwnPost ? (
            <SheetRow
              label={t("feed.actions.deletePost")}
              icon={TrashIcon}
              danger
              onPress={() => void deletePost()}
            />
          ) : (
            <SheetRow
              label={t("feed.actions.reportPost")}
              icon={FlagIcon}
              danger
              onPress={report}
            />
          )}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
});

export function usePostActionsSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("chat");

  return useCallback(
    (post: Post) =>
      show(<PostActionsPage post={post} />, {
        key: `post-actions-${post.id}`,
        header: "entity",
        entity: {
          avatar: <UserAvatar user={post.author} size="md" />,
          name: post.author?.displayName ?? t("unknownUser"),
          detail: dayjs(post.createdAt).calendar(undefined, calendarStrings),
        },
      }),
    [show, t],
  );
}
