import type { HistoryActor, HistoryEntry } from "@culmen/core/engines/history";

export const statusVariant = { Packed: "accent", Shipped: "success", Cancelled: "danger" } as const;

export type Status = keyof typeof statusVariant;

export interface Item {
  sku: string;
  name: string;
  quantity: number;
  price: number;
}

export const items: Item[] = [
  { sku: "TP-30-GRN", name: "Trail pack 30 L, green", quantity: 1, price: 45 },
  { sku: "RT-2", name: "Ridge tent, two person", quantity: 1, price: 90 },
  { sku: "CB-1L", name: "Canyon bottle 1 L", quantity: 2, price: 15 },
  { sku: "SS-1", name: "Summit stove", quantity: 1, price: 35 },
];

export const deliveryPrice = 8;
export const tax = 16.64;
export const itemsCount = items.reduce((sum, { quantity }) => sum + quantity, 0);
export const itemsTotal = items.reduce((sum, { quantity, price }) => sum + quantity * price, 0);

export const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const paid = usd.format(itemsTotal + deliveryPrice + tax);

const person = (name: string): HistoryActor => ({ kind: "person", id: name, name });

export const history: HistoryEntry[] = [
  {
    id: "placed",
    time: "2026-03-09T10:42Z",
    by: person("Mona Castillo"),
    summary: "Placed the order",
  },
  { id: "paid", time: "2026-03-09T10:43Z", summary: `Payment of ${paid} received by card` },
  {
    id: "address",
    time: "2026-03-10T09:15Z",
    by: person("Omar Haddad"),
    summary: "The customer asked for delivery to their office.",
    changes: [
      {
        field: "address",
        label: "Address",
        before: "12 Mill Road, Fairview 00398",
        after: "48 Harbor Lane, Floor 2, Fairview 00412",
      },
    ],
  },
  {
    id: "packed",
    time: "2026-03-11T14:20Z",
    by: person("Ada Okafor"),
    summary: "One parcel, 6.4 kg",
    changes: [{ field: "status", label: "Status", before: "To pack", after: "Packed" }],
  },
];

const leftPacked = (after: Status, summary?: string): HistoryEntry[] => [
  {
    id: after,
    time: "2026-03-12T11:05Z",
    by: person("You"),
    changes: [{ field: "status", label: "Status", before: "Packed", after }],
    ...(summary && { summary }),
  },
];

export const latest: Record<Status, HistoryEntry[]> = {
  Packed: [],
  Shipped: leftPacked("Shipped"),
  Cancelled: leftPacked("Cancelled", `The refund of ${paid} has started.`),
};
