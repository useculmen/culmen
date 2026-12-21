export interface Source {
  title: string;
  url: string;
  id?: string;
  quote?: string;
}

export const sourceLink = (url: string): { href: string | null; host: string } => {
  try {
    const { protocol, hostname } = new URL(url);
    const safe = protocol === "https:" || protocol === "http:";
    return { href: safe ? url : null, host: hostname.replace(/^www\./, "") };
  } catch {
    return { href: null, host: "" };
  }
};
