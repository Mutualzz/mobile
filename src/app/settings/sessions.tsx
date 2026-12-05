import { Redirect } from "expo-router";

export default function LegacySessionsSettingsRedirect() {
  return <Redirect href="/settings/security" />;
}
