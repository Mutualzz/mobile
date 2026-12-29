import { useState } from "react";

export const useDraft = <Draft extends object>(getInitial: () => Draft) => {
  const [base, setBase] = useState(getInitial);
  const [draft, setDraft] = useState(base);

  const changedKeys = (Object.keys(base) as (keyof Draft)[]).filter(
    (key) => base[key] !== draft[key],
  );

  return {
    draft,
    setDraft,
    dirty: changedKeys.length > 0,
    changes: Object.fromEntries(
      changedKeys.map((key) => [key, draft[key]]),
    ) as Partial<Draft>,
    reset: () => setDraft(base),
    commitBase: (nextBase: Draft) => {
      setBase(nextBase);
      setDraft(nextBase);
    },
  };
};
