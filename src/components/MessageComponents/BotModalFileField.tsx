import type { APIFileField } from "@mutualzz/types";
import { useTranslation } from "react-i18next";
import { findCountProblem } from "./botModalAnswers";
import { type FieldProps, FieldShell } from "./FieldShell";
import { FilePicker } from "./FilePicker";

export const BotModalFileField = ({
  field,
  answer,
  onChange,
}: FieldProps<APIFileField>) => {
  const { t } = useTranslation("chat");
  const files = answer.files ?? [];

  return (
    <FieldShell
      field={field}
      problem={files.length > 0 ? findCountProblem(field, files, t) : null}
    >
      <FilePicker
        rule={field}
        files={files}
        maxValues={field.maxValues}
        chooseLabel={t("components.chooseFiles", { number: field.maxValues })}
        onChange={(picked) => onChange({ files: picked })}
      />
    </FieldShell>
  );
};
