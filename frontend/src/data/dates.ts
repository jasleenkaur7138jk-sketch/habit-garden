// Local calendar-date helpers. Dates are "YYYY-MM-DD" strings in local time.
// Day arithmetic uses calendar fields (never +24h) so DST changes are safe.
const pad = (n: number) => String(n).padStart(2, "0");

export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k: string) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (k: string, n: number) => {
  const d = fromKey(k);
  return toKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
};
export const todayKey = () => toKey(new Date());
export const isWeekday = (k: string) => {
  const w = fromKey(k).getDay();
  return w >= 1 && w <= 5;
};
export const formatLong = (k: string) =>
  fromKey(k).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
export const formatShort = (k: string) =>
  fromKey(k).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
export const weekdayLetter = (k: string) => fromKey(k).toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2);
export const formatTime = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 === 0 ? 12 : h % 12}:${pad(m)} ${suffix}`;
};
export const timeFromDate = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const dateFromTime = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
};
export const isValidTime = (hhmm: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm);
