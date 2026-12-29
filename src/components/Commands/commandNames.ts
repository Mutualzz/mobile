import type { LocalizableText } from "@mutualzz/types";

type Named = Pick<LocalizableText, "nameLocalized"> & { name: string };

export const getName = ({ name, nameLocalized }: Named) =>
  nameLocalized ?? name;

export const getDescription = ({
  description,
  descriptionLocalized,
}: Pick<LocalizableText, "descriptionLocalized"> & { description?: string }) =>
  descriptionLocalized ?? description;

export const listNames = ({ name, nameLocalized }: Named) =>
  nameLocalized ? [nameLocalized, name] : [name];
