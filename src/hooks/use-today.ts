import { useEffect, useState } from "react";
import { toDayKey } from "@/lib/stats";

/** Local calendar day, updating at midnight. */
export function useToday() {
  const [today, setToday] = useState(() => toDayKey(new Date()));
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = toDayKey(new Date());
      setToday((t) => (t === now ? t : now));
    }, 30000);
    return () => window.clearInterval(id);
  }, []);
  return today;
}
