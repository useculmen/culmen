import "@culmen/css/memory-panel.css";
import type { MemoryRow } from "@culmen/core";
import { createSignal } from "solid-js";
import { MemoryPanel } from "./memory-panel.tsx";

export function Example() {
  const [items, setItems] = createSignal<readonly MemoryRow[]>([
    { id: "tax", text: "Prices in offers are always without tax.", source: "You told it" },
  ]);
  return (
    <MemoryPanel
      items={items()}
      onAdd={(text) => {
        setItems((all) => [...all, { id: crypto.randomUUID(), text, source: "You told it" }]);
      }}
      onEdit={(id, text) => {
        setItems((all) => all.map((row) => (row.id === id ? { ...row, text } : row)));
      }}
      onForget={(id) => setItems((all) => all.filter((row) => row.id !== id))}
    />
  );
}
