import {
  InputDefault,
  type InputRootProps,
  Typography,
} from "@mutualzz/ui-native";
import { StyleSheet, View } from "react-native";

interface Props extends Omit<InputRootProps, "error"> {
  label: string;
  error?: string | null;
}

export const OnboardingField = ({ label, error, ...inputProps }: Props) => (
  <View style={styles.field}>
    <Typography level="body-sm" weight={500}>
      {label}
    </Typography>
    <InputDefault fullWidth accessibilityLabel={label} {...inputProps} />
    {error ? (
      <Typography level="body-sm" color="danger" variant="plain">
        {error}
      </Typography>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
});
