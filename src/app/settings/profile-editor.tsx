import { ProfileEditorScreen } from "@components/UserSettings/ProfileEditorScreen";
import { useLocalSearchParams } from "expo-router";
import { observer } from "mobx-react-lite";

export default observer(function ProfileEditorRoute() {
  const { spaceId } = useLocalSearchParams<{ spaceId?: string }>();
  return <ProfileEditorScreen initialSpaceId={spaceId ?? null} />;
});
