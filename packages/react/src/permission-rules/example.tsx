"use client";

import "@culmen/css/permission-rules.css";
import type { PermissionRule } from "@culmen/core";
import { useState } from "react";
import { PermissionRules } from "./index.ts";

export function Example() {
  const [rules, setRules] = useState<readonly PermissionRule[]>([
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
      items={rules}
      onDecisionChange={(id, decision) => {
        setRules((all) => all.map((rule) => (rule.id === id ? { ...rule, decision } : rule)));
      }}
      onRemove={(id) => setRules((all) => all.filter((rule) => rule.id !== id))}
    />
  );
}
