import "@culmen/css/usage-budget.css";
import spec from "@culmen/core/specs/usage-budget";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { LocaleProvider } from "../locale/locale.tsx";
import { UsageBudget } from "./usage-budget.tsx";

const dollars: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };

const meta = {
  title: "Components/Agents/UsageBudget",
  component: UsageBudget,
  parameters: { spec },
  args: { label: "Spent today", used: 18.4, limit: 50, format: dollars },
  render: (args) => (
    <div style={{ "max-inline-size": "20rem" }}>
      <UsageBudget {...args} />
    </div>
  ),
} satisfies Meta<typeof UsageBudget>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithinBudget: Story = {};

export const EveryTone: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "1.25rem", "max-inline-size": "20rem" }}>
      <UsageBudget label="Research agent" used={12} limit={50} format={dollars} />
      <UsageBudget label="Release agent" used={42.5} limit={50} format={dollars} />
      <UsageBudget label="Test agent" used={50} limit={50} format={dollars} />
      <UsageBudget label="Docs agent" used={63.2} limit={50} format={dollars} />
    </div>
  ),
};

export const NoBudget: Story = {
  args: { label: "Paid tools", used: 0, limit: 0 },
};

export const Tokens: Story = {
  args: {
    label: "Tokens for this release",
    used: 1_240_000,
    limit: 2_000_000,
    warnAt: 0.6,
    format: { notation: "compact", maximumFractionDigits: 2 },
  },
};

export const German: Story = {
  render: () => (
    <LocaleProvider
      locale="de-DE"
      messages={{
        "usageBudget.used": "{used} von {limit}",
        "usageBudget.left": "{amount} übrig",
      }}
    >
      <div style={{ "max-inline-size": "20rem" }}>
        <UsageBudget
          label="Ausgaben für automatisierte Regressionstests in diesem Monat"
          used={1234.5}
          limit={2000}
          format={{ style: "currency", currency: "EUR" }}
        />
      </div>
    </LocaleProvider>
  ),
};
