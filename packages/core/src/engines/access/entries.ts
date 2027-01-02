import type { TranslateGroup } from "../../translate.ts";
import type { accessListMessages } from "../../messages/access-list.ts";

export const accessKinds = ["person", "group", "invitation"] as const;

export const invitationStatuses = ["pending", "expired"] as const;

export interface AccessRole {
  value: string;
  label: string;
  description?: string | undefined;
}

export interface AccessEntry {
  id: string;
  kind: (typeof accessKinds)[number];
  name: string;
  email?: string | undefined;
  src?: string | undefined;
  role: string;
  status?: (typeof invitationStatuses)[number] | undefined;
  sentAt?: string | undefined;
  expiresAt?: string | undefined;
  setBy?: string | undefined;
  isYou?: boolean | undefined;
  isOutside?: boolean | undefined;
  roles?: readonly string[] | undefined;
  canRemove?: boolean | undefined;
}

export interface GeneralAccess {
  value: string;
  options: readonly AccessRole[];
}

export type AccessTranslate = TranslateGroup<typeof accessListMessages>;

const youFirst = (a: AccessEntry, b: AccessEntry) => Number(b.isYou ?? false) - Number(!!a.isYou);

const sentTime = ({ sentAt }: AccessEntry) => Date.parse(sentAt ?? "") || 0;

export const accessGroups = (entries: readonly AccessEntry[], locale?: string) => {
  const { compare } = new Intl.Collator(locale);
  return {
    people: entries
      .filter(({ kind }) => kind !== "invitation")
      .toSorted((a, b) => youFirst(a, b) || compare(a.name, b.name)),
    invitations: entries
      .filter(({ kind }) => kind === "invitation")
      .toSorted((a, b) => sentTime(b) - sentTime(a)),
  };
};

export const onlyOwner = (
  entries: readonly AccessEntry[],
  ownerRole: string | undefined,
  running: ReadonlyMap<string | symbol, { value?: string; isLeaving?: boolean }> = new Map(),
): string | undefined => {
  const owners = entries.filter(({ id, kind, role }) => {
    if (kind === "invitation" || role !== ownerRole) return false;
    const { value = role, isLeaving } = running.get(id) ?? {};
    return value === ownerRole && !isLeaving;
  });
  return owners.length === 1 ? owners[0]!.id : undefined;
};

export const inviteRoles = (roles: readonly AccessRole[], ownerRole: string | undefined) =>
  roles.filter(({ value }) => value !== ownerRole);

export const roleChoices = (
  entry: AccessEntry,
  roles: readonly AccessRole[],
  { ownerRole, isOnlyOwner }: { ownerRole: string | undefined; isOnlyOwner: boolean },
): readonly AccessRole[] => {
  if (entry.setBy || isOnlyOwner) return [];
  const offered = entry.kind === "invitation" ? inviteRoles(roles, ownerRole) : roles;
  const others = offered.filter(
    ({ value }) => value !== entry.role && (entry.roles?.includes(value) ?? true),
  );
  if (others.length === 0) return [];
  if (!roles.some(({ value }) => value === entry.role))
    return [{ value: entry.role, label: entry.role }, ...others];
  return roles.filter((role) => role.value === entry.role || others.includes(role));
};

export const canRemove = (entry: AccessEntry, isOnlyOwner: boolean) =>
  entry.canRemove !== false && !entry.setBy && !isOnlyOwner;

export const roleLabel = (role: string, roles: readonly AccessRole[]) =>
  roles.find(({ value }) => value === role)?.label ?? role;

export type AccessChange = { kind: "remove" } | { kind: "role"; role: string };

export const needsConfirm = (
  entry: AccessEntry,
  change: AccessChange,
  roles: readonly AccessRole[],
) => {
  if (!entry.isYou) return false;
  if (change.kind === "remove") return true;
  const rank = (role: string) => roles.findIndex(({ value }) => value === role);
  return rank(change.role) > rank(entry.role);
};

export interface AccessNote {
  before: string;
  time?: string;
  after?: string;
}

const timed = (text: string, time: string): AccessNote => {
  const [before = "", after = ""] = text.split("\n");
  return { before, time, after };
};

export const accessNotes = (
  entry: AccessEntry,
  isOnlyOwner: boolean,
  t: AccessTranslate,
): readonly AccessNote[] => {
  const { kind, email, name, status, sentAt, expiresAt, setBy } = entry;
  const notes: AccessNote[] = [];
  if (kind === "group") notes.push({ before: t("accessList.group") });
  if (email && email !== name) notes.push({ before: email });
  if (kind === "invitation") {
    if (sentAt) notes.push(timed(t("accessList.invitedAt", { time: "\n" }), sentAt));
    else notes.push({ before: t("accessList.pending") });
    if (status === "expired") notes.push({ before: t("accessList.expired") });
    else if (expiresAt) notes.push(timed(t("accessList.expiresAt", { time: "\n" }), expiresAt));
  }
  if (setBy) notes.push({ before: t("accessList.setBy", { name: setBy }) });
  else if (isOnlyOwner) notes.push({ before: t("accessList.onlyOwner") });
  return notes;
};
