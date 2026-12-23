import "@culmen/css/memory-panel.css";
import type { MemoryRow } from "@culmen/core";
import spec from "@culmen/core/specs/memory-panel";
import { createSignal, untrack } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { MemoryPanel, type MemoryPanelProps } from "./memory-panel.tsx";

const items: MemoryRow[] = [
  {
    id: "tax",
    text: "Prices in offers are always without tax.",
    source: "Offer for Lind & Sons",
    time: "12 March",
  },
  {
    id: "tone",
    text: "Letters to suppliers are short and have no small talk.",
    source: "You told it",
    time: "2 April",
  },
  {
    id: "week",
    text: "The week plan is sent on Friday before noon.",
    source: "Week plan 14",
    time: "4 April",
  },
];

function Editable(props: MemoryPanelProps) {
  const [rows, setRows] = createSignal(untrack(() => props.items));
  return (
    <div style={{ "inline-size": "min(32rem, 100vw - 2rem)" }}>
      <MemoryPanel
        {...props}
        items={rows()}
        onAdd={(text) => {
          setRows((all) => [...all, { id: crypto.randomUUID(), text, source: "You told it" }]);
        }}
        onEdit={(id, text) => {
          setRows((all) => all.map((row) => (row.id === id ? { ...row, text } : row)));
        }}
        onForget={(id) => {
          setRows((all) => all.filter((row) => row.id !== id));
        }}
      />
    </div>
  );
}

const meta = {
  title: "Components/Agents/MemoryPanel",
  component: MemoryPanel,
  parameters: { spec },
  args: { items, onRememberingChange: fn() },
  render: (args) => <Editable {...args} />,
} satisfies Meta<typeof MemoryPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Remembered: Story = {};

export const Empty: Story = { args: { items: [] } };
