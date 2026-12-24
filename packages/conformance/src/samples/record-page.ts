import type { ActivityEntry } from "@culmen/core";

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

export const history: ActivityEntry[] = [
  { title: "Mona Castillo placed the order", time: "Mar 9, 10:42" },
  { title: "Payment received", detail: `${paid} by card`, time: "Mar 9, 10:43", tone: "success" },
  {
    title: "Omar Haddad changed the address",
    detail: "The customer asked for delivery to their office.",
    time: "Mar 10, 09:15",
  },
  { title: "Ada Okafor packed 5 items", detail: "One parcel, 6.4 kg", time: "Mar 11, 14:20" },
];

export const shippedEntry: ActivityEntry = {
  title: "You marked the order as shipped",
  time: "Mar 12, 11:05",
  tone: "success",
};

export const cancelledEntry: ActivityEntry = {
  title: "You cancelled the order",
  detail: `The refund of ${paid} has started.`,
  time: "Mar 12, 11:05",
  tone: "danger",
};

export const latest = { Packed: [], Shipped: [shippedEntry], Cancelled: [cancelledEntry] };
