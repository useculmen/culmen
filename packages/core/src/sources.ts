export interface Source {
  title: string;
  url?: string;
  id?: string;
  quote?: string;
  score?: number;
}

export const sourceMatch = (score: number | undefined, locale?: string): string | undefined => {
  if (typeof score !== "number") return undefined;
  const percent = Math.round(score * 100);
  return percent >= 0 && percent <= 100
    ? new Intl.NumberFormat(locale, { style: "percent" }).format(Math.abs(percent) / 100)
    : undefined;
};

export const sourceLink = (url: string | undefined): { href: string | null; host: string } => {
  if (url === undefined) return { href: null, host: "" };
  try {
    const { protocol, hostname } = new URL(url);
    const safe = protocol === "https:" || protocol === "http:";
    return { href: safe ? url : null, host: hostname.replace(/^www\./, "") };
  } catch {
    return { href: null, host: "" };
  }
};
