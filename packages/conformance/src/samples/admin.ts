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

export const statusVariant = { Active: "success", Invited: "accent", Suspended: "danger" } as const;

export const memberFields: FilterField[] = [
  { key: "role", label: "Role", options: ["Owner", "Admin", "Editor", "Viewer"] },
  { key: "status", label: "Status", options: ["Active", "Invited", "Suspended"] },
];
