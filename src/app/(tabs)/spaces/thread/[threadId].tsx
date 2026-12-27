import { ThreadScreen } from "@components/Thread/ThreadScreen";
import { useSwipeBackChrome } from "@hooks/useSwipeBackChrome";
import { useLocalSearchParams } from "expo-router";

export default function ThreadRoute() {
  useSwipeBackChrome();
  const { threadId } = useLocalSearchParams<{ threadId: string }>();
  if (!threadId) return null;
  return <ThreadScreen key={threadId} threadId={threadId} />;
}
