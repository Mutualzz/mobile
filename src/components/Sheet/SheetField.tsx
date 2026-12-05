import {
  Box,
  InputDefault,
  InputPassword,
  Typography,
  type InputPasswordProps,
  type InputRootProps,
} from "@mutualzz/ui-native";
import { forwardRef } from "react";
import { StyleSheet, type TextInput } from "react-native";

type SheetFieldProps = Omit<InputRootProps & InputPasswordProps, "error"> & {
  label?: string;
  required?: boolean;
  caption?: string;
  error?: string | null;
};

export const SheetField = forwardRef<TextInput, SheetFieldProps>(
  ({ label, required, caption, error, type, ...inputProps }, ref) => (
    <Box style={styles.field}>
      {label ? (
        <Typography weight={500} level="body-sm">
          {label}
          {required ? (
            <Typography variant="plain" color="danger">
              {" *"}
            </Typography>
          ) : null}
        </Typography>
      ) : null}
      {type === "password" ? (
        <InputPassword
          accessibilityLabel={label}
          {...inputProps}
          ref={ref}
          fullWidth
        />
      ) : (
        <InputDefault
          autoCapitalize="none"
          accessibilityLabel={label}
          {...inputProps}
          ref={ref}
          fullWidth
        />
      )}
      {caption ? (
        <Typography level="body-xs" textColor="muted">
          {caption}
        </Typography>
      ) : null}
      {error ? (
        <Typography
          variant="plain"
          color="danger"
          level="body-sm"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Typography>
      ) : null}
    </Box>
  ),
);

SheetField.displayName = "SheetField";

const styles = StyleSheet.create({
  field: {
    width: "100%",
    flexDirection: "column",
    gap: 4,
  },
});
