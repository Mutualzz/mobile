import { useEffect, useState } from "react";

export const useRemainingSeconds = (endsAt: number) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (endsAt <= Date.now()) return;
    setNow(Date.now());
    const interval = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= endsAt) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [endsAt]);

  return Math.max(0, Math.ceil((endsAt - now) / 1000));
};
