import { ProfilePreviewScreen } from "@components/UserSettings/ProfilePreviewScreen";
import { observer } from "mobx-react-lite";

export default observer(function SpaceProfilePreviewRoute() {
  return <ProfilePreviewScreen scope="space" />;
});
