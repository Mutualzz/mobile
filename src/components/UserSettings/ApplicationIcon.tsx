import { type APIApplication, CDNRoutes } from "@mutualzz/types";
import { useTheme } from "@mutualzz/ui-native";
import { REST } from "@stores/REST.store";
import { GameControllerIcon } from "phosphor-react-native";
import { Image, StyleSheet, View } from "react-native";

export const APPLICATIONS_QUERY_KEY = ["applications", "@me"] as const;

export const ApplicationIcon = ({
  application,
  size = 64,
}: {
  application: APIApplication;
  size?: number;
}) => {
  const { theme } = useTheme();
  const radius = Math.round(size * 0.1875);

  if (!application.icon)
    return (
      <View
        style={[
          styles.placeholder,
          { width: size, height: size, borderRadius: radius },
        ]}
      >
        <GameControllerIcon
          size={size / 2}
          weight="fill"
          color={theme.typography.colors.primary}
        />
      </View>
    );

  return (
    <Image
      accessibilityLabel={application.name}
      source={{
        uri: REST.makeCDNUrl(
          CDNRoutes.applicationIcon(application.id, application.icon),
        ),
      }}
      style={{ width: size, height: size, borderRadius: radius }}
    />
  );
};

const styles = StyleSheet.create({
  placeholder: {
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.5,
  },
});
