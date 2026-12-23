export const lastDays = (count: number, today?: string): readonly [start: string, end: string] => {
  const now = new Date();
  const end = today
    ? new Date(`${today}T00:00:00Z`)
    : new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - count + 1);
  return [start.toISOString().slice(0, 10), end.toISOString().slice(0, 10)];
};
