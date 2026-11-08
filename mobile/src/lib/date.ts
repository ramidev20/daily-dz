/** Local 'YYYY-MM-DD' key. */
export function dayKey(d: Date = new Date()) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export const isHotSeason = (d: Date = new Date()) => d.getMonth() >= 5 && d.getMonth() <= 8; // June–September

export const minutesOf = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

export const nowMinutes = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
