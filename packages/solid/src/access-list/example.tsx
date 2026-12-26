import "@culmen/css/access-list.css";
import type { AccessEntry } from "@culmen/core/engines/access";
import { createSignal } from "solid-js";
import { AccessList } from "./access-list.tsx";

export function Example() {
  const [entries, setEntries] = createSignal<readonly AccessEntry[]>([
    { id: "ada", kind: "person", name: "Ada Okafor", role: "owner", isYou: true },
    { id: "lena", kind: "person", name: "Lena Fischer", email: "lena@acme.io", role: "editor" },
  ]);
  return (
    <AccessList
      label="People on Atlas"
      entries={entries()}
      roles={[
        { value: "owner", label: "Owner" },
        { value: "editor", label: "Editor" },
        { value: "viewer", label: "Viewer" },
      ]}
      ownerRole="owner"
      onInvite={({ emails, role }) => {
        const invited = emails.map((email): AccessEntry => ({
          id: email,
          kind: "invitation",
          name: email,
          email,
          role,
        }));
        setEntries((all) => [...all, ...invited]);
      }}
      onRoleChange={(id, role) => {
        setEntries((all) => all.map((entry) => (entry.id === id ? { ...entry, role } : entry)));
      }}
      onRemove={(id) => {
        setEntries((all) => all.filter((entry) => entry.id !== id));
      }}
    />
  );
}
