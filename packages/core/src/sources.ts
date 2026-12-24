export interface Source {
  title: string;
  url?: string;
  id?: string;
  quote?: string;
}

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
