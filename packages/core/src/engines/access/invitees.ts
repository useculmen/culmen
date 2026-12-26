import { hasHidden } from "../../hidden-text.ts";
import type { AccessEntry, AccessTranslate } from "./entries.ts";

export interface InviteeProblem {
  email: string;
  reason: "invalid" | "has-access" | "invited" | "refused";
  message?: string;
  entry?: AccessEntry;
}

export interface InviteeCheck {
  problems: readonly InviteeProblem[];
  outside: readonly string[];
  over: number;
}

export interface InviteeRules {
  entries: readonly AccessEntry[];
  domains?: readonly string[] | undefined;
  most: number;
}

export const emailKey = (email: string) => email.toLowerCase();

const quotedName = /"[^"]*"\s*(?=<)/g;
const address = /<([^<>]*)>/g;
const emailShape = /^[^\s@<>"(),:;[\]\\]+@[^\s@<>"(),:;[\]\\.]+(\.[^\s@<>"(),:;[\]\\.]+)+$/u;

const isEmail = (text: string) => emailShape.test(text) && !hasHidden(text);

const inPart = (part: string, next: string | undefined): readonly string[] => {
  const addresses = Array.from(part.matchAll(address), ([, inside]) => inside!.trim());
  if (addresses.length > 0) return addresses;
  const words = part.trim().split(/\s+/);
  const emails = words.filter((word) => word.includes("@"));
  if (emails.length > 0) return emails;
  const isStartOfName = next !== undefined && /<[^<>]*@[^<>]*>/.test(next);
  return isStartOfName ? [] : [part.trim()];
};

export const uniqueEmails = (emails: readonly string[]): readonly string[] => {
  const keys = emails.map(emailKey);
  return emails.filter((_, index) => keys.indexOf(keys[index]!) === index);
};

export const readEmails = (text: string): readonly string[] => {
  const parts = text.replaceAll(quotedName, " ").split(/[,;\n\t]/);
  return uniqueEmails(
    parts.flatMap((part, index) => inPart(part, parts[index + 1])).filter((email) => email !== ""),
  );
};

export const checkEmails = (
  emails: readonly string[],
  { entries, domains, most }: InviteeRules,
): InviteeCheck => {
  const known = new Map(
    entries.flatMap((entry) => (entry.email ? [[emailKey(entry.email), entry] as const] : [])),
  );
  const own = domains?.map((domain) => domain.toLowerCase().replace(/^@/, ""));
  const problems: InviteeProblem[] = [];
  const outside: string[] = [];
  for (const email of emails) {
    const entry = known.get(emailKey(email));
    if (!isEmail(email)) problems.push({ email, reason: "invalid" });
    else if (entry?.kind === "invitation") problems.push({ email, reason: "invited", entry });
    else if (entry) problems.push({ email, reason: "has-access", entry });
    else if (own && !own.includes(emailKey(email).split("@")[1]!)) outside.push(email);
  }
  return { problems, outside, over: Math.max(0, emails.length - most) };
};

export const inviteeProblemText = (
  { email, reason, message }: InviteeProblem,
  t: AccessTranslate,
) => {
  if (reason === "invalid") return t("accessList.invalid", { email });
  if (reason === "has-access") return t("accessList.hasAccess", { email });
  if (reason === "invited") return t("accessList.invited", { email });
  return t("accessList.refusedEmail", { email, message: message ?? "" });
};
