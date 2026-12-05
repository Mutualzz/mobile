import { Redirect, useLocalSearchParams, type Href } from "expo-router";

export default function LegacyDiscordImportSettingsRedirect() {
  const { guild } = useLocalSearchParams<{ guild?: string }>();
  const guildQuery = guild ? `&guild=${encodeURIComponent(guild)}` : "";

  return (
    <Redirect
      href={`/settings/connections?tab=discord-import${guildQuery}` as Href}
    />
  );
}
