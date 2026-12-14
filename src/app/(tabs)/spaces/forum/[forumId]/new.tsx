import { CreateForumPostScreen } from "@components/Forum/CreateForumPostScreen";
import { useLocalSearchParams } from "expo-router";

export default function CreateForumPostRoute() {
  const { forumId } = useLocalSearchParams<{ forumId: string }>();
  if (!forumId) return null;
  return <CreateForumPostScreen key={forumId} forumId={forumId} />;
}
