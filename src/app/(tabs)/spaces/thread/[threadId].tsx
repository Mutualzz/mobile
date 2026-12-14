import { ThreadScreen } from "@components/Thread/ThreadScreen";
import { useLocalSearchParams } from "expo-router";

export default function ThreadRoute() {
  const { threadId } = useLocalSearchParams<{ threadId: string }>();
  if (!threadId) return null;
  return <ThreadScreen key={threadId} threadId={threadId} />;
}
