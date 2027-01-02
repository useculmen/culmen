import "@culmen/css/permission-rules.css";
import type { PermissionRule } from "@culmen/core";
import spec from "@culmen/core/specs/permission-rules";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { PermissionRules } from "./permission-rules.tsx";
import type { PermissionRulesProps } from "./types.ts";

const items: PermissionRule[] = [
  { id: "read", title: "Read orders and invoices", decision: "allow" },
  {
    id: "mail",
    title: "Send email",
    description: "To people outside the company",
    decision: "ask",
  },
  { id: "pay", title: "Pay invoices", description: "Up to €500", decision: "ask" },
  { id: "delete", title: "Delete invoices", decision: "deny", setBy: "Finance" },
];

function Editable(props: PermissionRulesProps) {
  const [rules, setRules] = useState(props.items);
  return (
    <div style={{ inlineSize: "min(32rem, 100vw - 2rem)" }}>
      <PermissionRules
        {...props}
        items={rules}
        onDecisionChange={(id, decision) => {
          setRules((all) => all.map((rule) => (rule.id === id ? { ...rule, decision } : rule)));
        }}
        onRemove={(id) => {
          setRules((all) => all.filter((rule) => rule.id !== id));
        }}
      />
    </div>
  );
}

const meta = {
  title: "Components/Agents/PermissionRules",
  component: PermissionRules,
  parameters: { spec },
  args: { items },
  render: (args) => <Editable {...args} />,
} satisfies Meta<typeof PermissionRules>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Rules: Story = {};
