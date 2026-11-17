import { addDays, dayKey, parseDay } from './date';

/** Consecutive days (ending today, or yesterday if today isn't done yet) that met the goal. */
export function streakOf(log: Record<string, number>, goal: number) {
  let d = dayKey();
  if ((log[d] ?? 0) < goal) d = addDays(d, -1);
  let n = 0;
  while ((log[d] ?? 0) >= goal) { n++; d = addDays(d, -1); }
  return n;
}

/** Pages read on each of the last `n` days, oldest first. */
export function lastDays(log: Record<string, number>, n = 7) {
  const today = dayKey();
  return Array.from({ length: n }, (_, i) => {
    const key = addDays(today, i - (n - 1));
    return { key, weekday: parseDay(key).getDay(), pages: log[key] ?? 0 };
  });
}
