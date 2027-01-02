import type {
  AccessEntry,
  AccessRole,
  GeneralAccess,
  Invitation,
} from "@culmen/core/engines/access";

export const teamRoles: readonly AccessRole[] = [
  { value: "owner", label: "Owner", description: "Runs the workspace and its billing." },
  { value: "admin", label: "Admin", description: "Manages people and settings." },
  { value: "editor", label: "Editor", description: "Creates and changes projects." },
  { value: "viewer", label: "Viewer", description: "Reads and comments." },
];

export const teamEntries: readonly AccessEntry[] = [
  {
    id: "ada",
    kind: "person",
    name: "Ada Okafor",
    email: "ada@acme.io",
    role: "owner",
    isYou: true,
  },
  { id: "grace", kind: "person", name: "Grace Lin", email: "grace@acme.io", role: "admin" },
  { id: "lena", kind: "person", name: "Lena Fischer", email: "lena@acme.io", role: "editor" },
  {
    id: "noor",
    kind: "person",
    name: "Noor Aziz",
    email: "noor@studio-north.com",
    role: "viewer",
    isOutside: true,
  },
  { id: "finance", kind: "group", name: "Finance", role: "viewer", setBy: "your company" },
  {
    id: "omar",
    kind: "invitation",
    name: "omar@acme.io",
    email: "omar@acme.io",
    role: "editor",
    status: "pending",
    sentAt: "2026-12-14",
  },
  {
    id: "mona",
    kind: "invitation",
    name: "mona@acme.io",
    email: "mona@acme.io",
    role: "viewer",
    status: "expired",
    sentAt: "2026-11-02",
  },
];

export const documentRoles: readonly AccessRole[] = [
  { value: "owner", label: "Owner" },
  { value: "editor", label: "Can edit" },
  { value: "commenter", label: "Can comment" },
  { value: "viewer", label: "Can view" },
];

export const documentEntries: readonly AccessEntry[] = [
  {
    id: "ada",
    kind: "person",
    name: "Ada Okafor",
    email: "ada@acme.io",
    role: "owner",
    isYou: true,
  },
  { id: "lena", kind: "person", name: "Lena Fischer", email: "lena@acme.io", role: "editor" },
  { id: "launch", kind: "group", name: "Launch team", role: "commenter" },
];

export const documentGeneral: GeneralAccess = {
  value: "invited",
  options: [
    {
      value: "invited",
      label: "Only people with access",
      description: "The link works for them only.",
    },
    {
      value: "company",
      label: "Everyone at Acme",
      description: "Anyone at Acme with the link can view.",
    },
  ],
};

export const documentLink = "https://acme.example/documents/launch-plan";

export const withInvited = (
  entries: readonly AccessEntry[],
  { emails, role }: Invitation,
): readonly AccessEntry[] => [
  ...entries,
  ...emails.map((email): AccessEntry => ({
    id: email,
    kind: "invitation",
    name: email,
    email,
    role,
    status: "pending",
  })),
];

export const withRole = (entries: readonly AccessEntry[], id: string, role: string) =>
  entries.map((entry) => (entry.id === id ? { ...entry, role } : entry));

export const without = (entries: readonly AccessEntry[], id: string) =>
  entries.filter((entry) => entry.id !== id);
