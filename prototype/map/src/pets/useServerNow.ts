import { useEffect, useState } from "react";

/** The server's time, renewed every half minute, so captures return at 00:00 UTC while a screen stays open. */
export function useServerNow(offset: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now + offset;
}
