// =====================================================
//  useNow — returns the current epoch milliseconds.
//  Captured once per mount to keep render pure. Pass
//  `intervalMs` to keep it ticking (for live countdowns).
// =====================================================

import { useEffect, useState } from 'react';

export function useNow(intervalMs?: number): number {
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    if (!intervalMs) return;
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}
