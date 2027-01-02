import "@culmen/css/permission-rules.css";
import type { PermissionRule } from "@culmen/core";
import { createSignal } from "solid-js";
import { PermissionRules } from "./permission-rules.tsx";

export function Example() {
  const [rules, setRules] = createSignal<readonly PermissionRule[]>([
    { id: "read", title: "Read orders and invoices", decision: "allow" },
    {
      id: "mail",
      title: "Send email",
      description: "To people outside the company",
      decision: "ask",
    },
  ]);
  return (
    <PermissionRules
      items={rules()}
      onDecisionChange={(id, decision) => {
        setRules((all) => all.map((rule) => (rule.id === id ? { ...rule, decision } : rule)));
      }}
      onRemove={(id) => setRules((all) => all.filter((rule) => rule.id !== id))}
    />
  );
}
