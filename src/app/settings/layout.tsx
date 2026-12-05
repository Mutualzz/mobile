import { Redirect } from "expo-router";

export default function LegacyLayoutSettingsRedirect() {
  return <Redirect href="/settings/appearance?tab=layout" />;
}
