import { AppLogo } from "@components/Logo/AppLogo";
import { Typography } from "@mutualzz/ui-native";
import { StyleSheet, View } from "react-native";

interface OnboardingHeadingProps {
  title: string;
  description?: string;
}

export const OnboardingHeading = ({
  title,
  description,
}: OnboardingHeadingProps) => (
  <View style={styles.heading}>
    <AppLogo size={48} />
    <Typography level="h4" style={styles.centered}>
      {title}
    </Typography>
    {description ? (
      <Typography level="body-sm" textColor="muted" style={styles.centered}>
        {description}
      </Typography>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  heading: {
    width: "100%",
    alignItems: "center",
    gap: 8,
  },
  centered: {
    textAlign: "center",
  },
});
