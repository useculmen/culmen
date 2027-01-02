import type { AccessEntry, AccessRole } from "@culmen/core/engines/access";
import type { FilterField } from "@culmen/core/filter";

export interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
  status: "Active" | "Invited" | "Suspended";
}

export const members: Member[] = [
  { id: "ada", name: "Ada Okafor", email: "ada@acme.io", role: "Owner", status: "Active" },
  { id: "grace", name: "Grace Lin", email: "grace@acme.io", role: "Admin", status: "Active" },
  { id: "omar", name: "Omar Haddad", email: "omar@acme.io", role: "Editor", status: "Invited" },
  { id: "lena", name: "Lena Fischer", email: "lena@acme.io", role: "Editor", status: "Active" },
  { id: "silas", name: "Silas Reed", email: "silas@acme.io", role: "Viewer", status: "Suspended" },
  { id: "mona", name: "Mona Castillo", email: "mona@acme.io", role: "Viewer", status: "Active" },
];

export const statusTone = { Active: "success", Invited: "accent", Suspended: "danger" } as const;

export const memberFields: FilterField[] = [
  { key: "role", label: "Role", options: ["Owner", "Admin", "Editor", "Viewer"] },
  { key: "status", label: "Status", options: ["Active", "Invited", "Suspended"] },
];

export const memberRoles: readonly AccessRole[] = [
  { value: "Owner", label: "Owner", description: "Runs the workspace and its billing." },
  { value: "Admin", label: "Admin", description: "Manages people and settings." },
  { value: "Editor", label: "Editor", description: "Creates and changes projects." },
  { value: "Viewer", label: "Viewer", description: "Reads and comments." },
];

export const memberAccess: readonly AccessEntry[] = members
  .filter(({ status }) => status !== "Suspended")
  .map(({ id, name, email, role, status }) => ({
    id,
    kind: status === "Invited" ? "invitation" : "person",
    name,
    email,
    role,
    isYou: id === "ada",
  }));
