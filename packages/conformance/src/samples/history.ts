import { defineFields } from "@culmen/core/engines/form";
import type { HistoryActor, HistoryEntry } from "@culmen/core/engines/history";
import { waitFor } from "./wait-for.ts";

export const orderFields = defineFields([
  {
    name: "status",
    label: "Status",
    type: "choice",
    options: ["To pack", "Packed", "Shipped", "Delivered", "Cancelled"],
  },
  { name: "packer", label: "Packer", type: "text" },
  { name: "shipBy", label: "Ship by", type: "date" },
  { name: "note", label: "Note", type: "text", multiline: true },
  { name: "tags", label: "Tags", type: "choices", options: ["Gift", "Late", "Fragile"] },
  { name: "total", label: "Total", type: "number" },
  { name: "insured", label: "Insured", type: "boolean" },
  { name: "doorCode", label: "Door code", type: "password" },
]);

export const ada: HistoryActor = { kind: "person", id: "ada", name: "Ada Okafor" };
export const omar: HistoryActor = { kind: "person", id: "omar", name: "Omar Haddad" };
export const planner: HistoryActor = { kind: "agent", id: "planner", name: "Planner" };

export const noteAt = (place: string) =>
  `Call the customer before you leave the depot, because the gate is locked. Leave the parcel at the ${place}, and take a picture of the label.`;

export const orderHistory: readonly HistoryEntry[] = [
  {
    id: "sent",
    time: "2026-03-12T11:05Z",
    by: ada,
    changes: [{ field: "status", before: "Packed", after: "Shipped" }],
  },
  {
    id: "address",
    time: "2026-03-11T14:20Z",
    by: planner,
    summary: "Read the reply of the customer",
    changes: [
      { field: "note", before: noteAt("front desk"), after: noteAt("side door") },
      { field: "tags", before: ["Gift", "Late"], after: ["Gift", "Fragile"] },
      { field: "doorCode", before: "4411", after: "8020" },
    ],
  },
  { id: "paid", time: "2026-03-11T09:43Z", summary: "Payment received" },
];

export const recordHistory: readonly HistoryEntry[] = [
  {
    id: "delivery",
    time: "2026-03-12T11:05Z",
    by: ada,
    changes: [
      { field: "status", before: "Packed", after: "Shipped" },
      { field: "shipBy", before: "2026-03-14", after: "2026-03-12" },
    ],
  },
  {
    id: "packer",
    time: "2026-03-11T14:20Z",
    by: planner,
    summary: "Grace is away this week",
    changes: [{ field: "packer", before: "Grace Lin", after: "Omar Haddad" }],
  },
  {
    id: "details",
    time: "2026-03-11T09:43Z",
    by: omar,
    changes: [
      { field: "status", before: "To pack", after: "Packed" },
      { field: "note", before: "", after: "Leave with the neighbor" },
      { field: "tags", before: ["Late"], after: ["Gift", "Fragile"] },
      { field: "total", before: 1180, after: 1240.5 },
      { field: "insured", before: false, after: true },
      { field: "doorCode", before: "4411", after: "8020" },
      { field: "carrier", label: "Carrier", before: "Harbor Freight", after: null },
    ],
  },
  { id: "paid", time: "2026-03-10", summary: "Payment received" },
  {
    id: "placed",
    time: "2026-03-10T08:12Z",
    by: { kind: "app", id: "shop", name: "Web shop" },
    summary: "Placed the order",
  },
];

export const earlierHistory: readonly HistoryEntry[] = [
  {
    id: "quote",
    time: "2026-03-10T07:55Z",
    by: ada,
    changes: [{ field: "total", before: 1310, after: 1180 }],
  },
  { id: "asked", time: "2026-03-08T16:30Z", by: omar, summary: "Wrote the first offer" },
];

const agreement = (days: number, city: string) =>
  `The supplier delivers within ${days} days after the order. The goods stay the property of the supplier until they are paid in full, and every claim is brought in ${city}. `;

export const longHistory: readonly HistoryEntry[] = [
  {
    id: "terms",
    time: "2026-04-02T10:15Z",
    by: ada,
    changes: [
      {
        field: "terms",
        label: "Terms",
        before: agreement(30, "Fairview"),
        after: agreement(45, "Northfield"),
      },
      { field: "contact", label: "Contact", before: null, after: noteAt("front desk") },
    ],
  },
  {
    id: "contract",
    time: "2026-04-01T09:00Z",
    by: omar,
    changes: [
      {
        field: "contract",
        label: "Contract",
        before: agreement(30, "Fairview").repeat(14),
        after: `${agreement(30, "Fairview").repeat(13)}${agreement(60, "Eastgate")}`,
      },
      {
        field: "link",
        label: "Link",
        before: `https://files.example.com/${"contract-".repeat(12)}v1`,
        after: `https://files.example.com/${"contract-".repeat(12)}v2`,
      },
    ],
  },
];

export const pressRestore = async (root: HTMLElement, isConfirmed: boolean): Promise<void> => {
  const press = async (parent: ParentNode, within = "") =>
    (
      await waitFor(
        () => parent.querySelector<HTMLElement>(`${within} .culmen-change-history__restore`),
        () => root.isConnected,
      )
    )?.click();
  await press(root);
  if (isConfirmed) await press(document, '[role="alertdialog"]');
};
