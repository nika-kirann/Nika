import { useEffect, useState } from 'react';

/**
 * Renders the time left until `deadline`. The deadline itself comes from the server
 * (re-anchored on every state update and once-per-second tick), so clients never run
 * their own independent timer.
 */
export function useCountdown(deadline, intervalMs = 200) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return undefined;
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [deadline, intervalMs]);
  if (!deadline) return { remainingMs: 0, seconds: 0 };
  const remainingMs = Math.max(0, deadline - now);
  return { remainingMs, seconds: Math.ceil(remainingMs / 1000) };
}
