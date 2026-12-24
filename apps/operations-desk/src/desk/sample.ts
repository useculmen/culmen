import type { ActivityEntry } from "@culmen/core";
import { showDay } from "./format.ts";

export const statuses = ["To pack", "Packed", "Shipped", "Delivered", "Cancelled"] as const;
export const deliveries = ["Standard", "Express", "Pickup"] as const;
export const packers = ["Ada Okafor", "Grace Lin", "Omar Haddad", "Lena Fischer"] as const;

export type Status = (typeof statuses)[number];

export interface Item {
  sku: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  customerId: string;
  customer: string;
  status: Status;
  placed: string;
  shipBy: string;
  delivery: (typeof deliveries)[number];
  packer: string;
  items: readonly Item[];
  total: number;
  note: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  city: string;
}

const products = [
  { sku: "TP-30", name: "Trail pack 30 L", price: 45 },
  { sku: "RT-2", name: "Ridge tent, two person", price: 90 },
  { sku: "CB-1L", name: "Canyon bottle 1 L", price: 15 },
  { sku: "SS-1", name: "Summit stove", price: 35 },
  { sku: "FL-8", name: "Fjord lantern", price: 28 },
];
const firstNames = ["Mona", "Silas", "Carla", "Ken", "Priya", "Jonas", "Amara", "Tomas"];
const lastNames = ["Castillo", "Reed", "Ruiz", "Adams", "Nair", "Lind"];
const cities = ["Fairview", "Harbor Point", "Northfield", "Eastgate", "Millbrook"];
const notes = ["", "", "Gift wrap", "", "", "Leave with the neighbor", "", "Call before delivery"];

const orderCount = 600;
const ordersPerDay = 12;
const dayLength = 86_400_000;

const pick = <V>(values: readonly V[], at: number) => values[at % values.length]!;

export const dayFromToday = (days: number) =>
  new Date(Date.now() + days * dayLength).toISOString().slice(0, 10);

export const customers: readonly Customer[] = Array.from({ length: 48 }, (_, at) => {
  const first = pick(firstNames, at);
  const last = pick(lastNames, at + Math.floor(at / 24));
  return {
    id: `C-${101 + at}`,
    name: `${first} ${last}`,
    email: `${first}.${last}@example.com`.toLowerCase(),
    city: pick(cities, at * 3),
  };
});

const statusAt = (at: number, daysLeft: number): Status => {
  if (at % 53 === 40) return "Cancelled";
  if (daysLeft > 1) return at % 3 === 0 ? "Packed" : "To pack";
  if (daysLeft > -6 && at % 11 === 4) return "To pack";
  return daysLeft > -3 ? "Shipped" : "Delivered";
};

export const sampleOrders = (): Order[] =>
  Array.from({ length: orderCount }, (_, at) => {
    const daysLeft = 4 + (at % 3) - Math.floor(at / ordersPerDay);
    const status = statusAt(at, daysLeft);
    const customer = pick(customers, at * 5 + Math.floor(at / 48));
    const items = Array.from({ length: 1 + (at % 3) }, (_item, line) => ({
      ...pick(products, at + line),
      quantity: 1 + ((at + line) % 2),
    }));
    return {
      id: `SO-${6120 - at}`,
      customerId: customer.id,
      customer: customer.name,
      status,
      placed: dayFromToday(daysLeft - 7),
      shipBy: dayFromToday(daysLeft),
      delivery: pick(deliveries, at % 7 === 0 ? 2 : at % 4 === 1 ? 1 : 0),
      packer: status === "To pack" && at % 2 === 0 ? "" : pick(packers, at),
      items,
      total: items.reduce((sum, { price, quantity }) => sum + price * quantity, 0),
      note: pick(notes, at * 3),
    };
  });

const steps = ["To pack", "Packed", "Shipped", "Delivered"] as const;

export const sampleHistory = ({ status, customer, packer, placed }: Order): ActivityEntry[] => {
  const time = showDay(placed);
  if (status === "Cancelled")
    return [
      { title: `${customer} placed the order`, time },
      { title: "The order was cancelled", tone: "danger" },
    ];
  const reached = steps.indexOf(status);
  return [
    { title: `${customer} placed the order`, time },
    { title: "Payment received", time, tone: "success" as const },
    ...(reached >= 1 ? [{ title: `${packer} packed the order` }] : []),
    ...(reached >= 2 ? [{ title: "The parcel was shipped" }] : []),
    ...(reached >= 3 ? [{ title: "The parcel was delivered", tone: "success" as const }] : []),
  ];
};
