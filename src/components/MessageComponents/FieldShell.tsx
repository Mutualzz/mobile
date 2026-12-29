import type { APIModalField } from "@mutualzz/types";
import { Box, Button, Typography, useTheme } from "@mutualzz/ui-native";
import type { PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";
import type { FieldAnswer } from "./botModalAnswers";

export interface FieldProps<Field extends APIModalField> {
  field: Field;
  answer: FieldAnswer;
  onChange: (answer: FieldAnswer) => void;
}

type FieldTexts = Pick<APIModalField, "label" | "description" | "required">;

interface ShellProps extends PropsWithChildren {
  field: FieldTexts;
  problem?: string | null;
  onClear?: () => void;
}

export const FieldLabel = ({ field }: { field: FieldTexts }) => (
  <Typography weight={500} level="body-md">
    {field.label}
    {field.required && (
      <Typography variant="plain" color="danger">
        {" *"}
      </Typography>
    )}
  </Typography>
);

export const FieldShell = ({
  field,
  problem,
  onClear,
  children,
}: ShellProps) => {
  const { t: tCommon } = useTranslation("common");
  const { theme } = useTheme();

  return (
    <Box gap={1}>
      <Box flexDirection="row" alignItems="center" gap={2}>
        <Box style={{ flex: 1 }}>
          <FieldLabel field={field} />
        </Box>
        {onClear && (
          <Button size="sm" variant="plain" color="neutral" onPress={onClear}>
            {tCommon("clear")}
          </Button>
        )}
      </Box>
      {field.description && (
        <Typography level="body-sm" textColor="muted">
          {field.description}
        </Typography>
      )}
      {children}
      {problem && (
        <Typography level="body-sm" textColor={theme.colors.danger}>
          {problem}
        </Typography>
      )}
    </Box>
  );
};
