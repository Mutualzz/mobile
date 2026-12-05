import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useConfirmDelete } from "@hooks/useConfirmDelete";
import { useReport } from "@hooks/useReport";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { calendarStrings } from "@mutualzz/client";
import type { Post } from "@stores/objects/Post";
import type { PostComment } from "@stores/objects/PostComment";
import { getCommentPlainText } from "@utils/postComments";
import dayjs from "dayjs";
import * as Clipboard from "expo-clipboard";
import { observer } from "mobx-react-lite";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  post: Post;
  comment: PostComment;
  onReply: (comment: PostComment) => void;
}

const CommentActionsPage = observer(({ post, comment, onReply }: Props) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { open: openReport } = useReport();
  const { t } = useTranslation("chat");
  const confirmDelete = useConfirmDelete();

  const isOwnComment = comment.authorId === app.account?.id;
  const canDelete = isOwnComment || post.authorId === app.account?.id;
  const plainText = getCommentPlainText(comment);

  const handleReply = () => {
    onReply(comment);
    page.pop();
  };

  const handleCopy = async () => {
    if (!plainText) return;
    try {
      await Clipboard.setStringAsync(plainText);
    } catch {
      return;
    }
    page.pop();
  };

  const handleDelete = () => {
    page.pop();
    void confirmDelete({
      title: t("feed.actions.deleteComment"),
      description: t("feed.deleteCommentConfirm"),
      onConfirm: () => comment.delete(),
    });
  };

  const handleReport = () =>
    openReport({
      targetType: "comment",
      targetId: comment.id,
      contentLabel: t("feed.report.thisComment"),
    });

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          <SheetRow label={t("feed.comments.reply")} onPress={handleReply} />
          {plainText ? (
            <SheetRow
              label={t("actions.copyText")}
              onPress={() => void handleCopy()}
            />
          ) : null}
        </SheetSection>
        {canDelete || !isOwnComment ? (
          <SheetSection>
            {canDelete ? (
              <SheetRow
                label={t("feed.actions.deleteComment")}
                danger
                onPress={handleDelete}
              />
            ) : null}
            {!isOwnComment ? (
              <SheetRow
                label={t("feed.actions.reportComment")}
                danger
                onPress={handleReport}
              />
            ) : null}
          </SheetSection>
        ) : null}
      </SheetSections>
    </SheetPage>
  );
});

export function useCommentActionsPage() {
  const { stack } = useSheetPage();
  const { t } = useTranslation("chat");

  return useCallback(
    (post: Post, comment: PostComment, onReply: Props["onReply"]) =>
      stack(
        <CommentActionsPage post={post} comment={comment} onReply={onReply} />,
        {
          key: `comment-actions-${comment.id}`,
          header: "entity",
          entity: {
            avatar: <UserAvatar user={comment.author} size="md" />,
            name: comment.author?.displayName ?? t("unknownUser"),
            detail: dayjs(comment.createdAt).calendar(
              undefined,
              calendarStrings,
            ),
          },
          size: "fit",
        },
      ),
    [stack, t],
  );
}
