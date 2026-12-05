import { Button } from "@components/Button";
import { ListSkeleton } from "@components/Skeletons";
import { useAppStore } from "@hooks/useStores";
import type { APIStaffNote } from "@mutualzz/types";
import { InputDefault, Typography } from "@mutualzz/ui-native";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import dayjs from "dayjs";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const NOTE_MAX_LENGTH = 2000;

interface Props {
  queryKey: readonly unknown[];
  loadPage: (
    before?: string,
  ) => Promise<{ notes: APIStaffNote[]; hasMore: boolean }>;
  addNote: (content: string) => Promise<void>;
}

export const StaffNotes = ({ queryKey, loadPage, addNote }: Props) => {
  const { t } = useTranslation("staff");
  const app = useAppStore();
  const queryClient = useQueryClient();
  const [content, setContent] = useState("");

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => loadPage(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.notes[lastPage.notes.length - 1]?.id
        : undefined,
  });

  const notes = data?.pages.flatMap((page) => page.notes) ?? [];

  const { mutate: submit, isPending: adding } = useMutation({
    mutationFn: () => addNote(content.trim()),
    onSuccess: () => {
      setContent("");
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: (exception) =>
      app.toasts.error(exception.message || t("user.notes.errorAdd")),
  });

  return (
    <View style={styles.container}>
      <InputDefault
        fullWidth
        multiline
        maxLength={NOTE_MAX_LENGTH}
        placeholder={t("user.notes.placeholder")}
        value={content}
        onChangeText={setContent}
      />
      <Button
        color="primary"
        variant="soft"
        disabled={adding || !content.trim()}
        onPress={() => submit()}
      >
        {adding ? t("user.notes.adding") : t("user.notes.add")}
      </Button>
      {isFetching && notes.length === 0 ? (
        <ListSkeleton label={t("home.loading")} count={2} lines={2} />
      ) : notes.length === 0 ? (
        <Typography level="body-sm" textColor="muted">
          {error?.message || t("user.notes.empty")}
        </Typography>
      ) : (
        <View style={styles.list}>
          {notes.map((note) => (
            <View key={note.id} style={styles.note}>
              <Typography level="body-sm">{note.content}</Typography>
              <Typography level="body-xs" textColor="muted">
                {note.author.globalName || note.author.username}
                {" · "}
                {dayjs(note.createdAt).format("MMM D, YYYY h:mm A")}
              </Typography>
            </View>
          ))}
          {hasNextPage ? (
            <Button
              color="neutral"
              variant="soft"
              disabled={isFetchingNextPage}
              onPress={() => void fetchNextPage()}
            >
              {isFetchingNextPage ? t("home.loading") : t("home.loadMore")}
            </Button>
          ) : null}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  list: {
    gap: 12,
  },
  note: {
    gap: 2,
  },
});
