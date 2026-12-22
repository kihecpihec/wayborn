import { useEffect, useState } from "react";

/** The server's time, renewed every half minute, so trips return at 00:00 UTC while a screen stays open. A trip under way
 *  asks for it more often. */
export function useServerNow(offset: number, every = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(timer);
  }, [every]);
  return now + offset;
}
