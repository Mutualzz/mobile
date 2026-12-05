import { ThemeCreatorPreviewScreen } from "@components/UserSettings/ThemeCreator/preview/ThemeCreatorPreview";
import { useRequireSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { observer } from "mobx-react-lite";

const SpaceThemeCreatorPreviewRoute = () => {
  const { space } = useRequireSpaceSettingsAccess();
  if (!space) return null;

  return <ThemeCreatorPreviewScreen />;
};

export default observer(SpaceThemeCreatorPreviewRoute);
