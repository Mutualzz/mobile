import { useState } from "react";

const drafts = new Map<string, string>();

export const useTicketDraft = (key: string) => {
  const [draft, setDraft] = useState(() => drafts.get(key) ?? "");

  const updateDraft = (value: string) => {
    if (value) drafts.set(key, value);
    else drafts.delete(key);
    setDraft(value);
  };

  return [draft, updateDraft] as const;
};
