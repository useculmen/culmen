import type { Scope } from "@culmen/core";

export const iconPaths = {
  home: ["M5 12h-2l9 -9l9 9h-2", "M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7"],
  inbox: [
    "M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z",
    "M4 13h3l3 3h4l3 -3h3",
  ],
  folder: ["M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2"],
  chart: ["M4 20v-6", "M10 20v-12", "M16 20v-8", "M22 20h-20"],
  team: [
    "M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0",
    "M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2",
    "M16 3.13a4 4 0 0 1 0 7.75",
  ],
  settings: [
    "M4 6h8",
    "M16 6h4",
    "M4 12h2",
    "M10 12h10",
    "M4 18h11",
    "M19 18h1",
    "M14 4v4",
    "M8 10v4",
    "M17 16v4",
  ],
} as const;

export const main: readonly { label: string; icon: keyof typeof iconPaths; badge?: string }[] = [
  { label: "Home", icon: "home" },
  { label: "Inbox", icon: "inbox", badge: "12" },
  { label: "Reports", icon: "chart" },
  { label: "Team", icon: "team" },
];

export const organizations: readonly Scope[] = [
  { value: "acme", label: "Acme Inc", description: "Enterprise plan" },
  { value: "northwind", label: "Northwind", description: "Team plan" },
];

export const teams: Readonly<Record<string, readonly [Scope, ...Scope[]]>> = {
  acme: [
    { value: "design", label: "Design", description: "8 members" },
    { value: "platform", label: "Platform", description: "14 members" },
  ],
  northwind: [{ value: "orders", label: "Orders", description: "5 members" }],
};

export const projects: Readonly<Record<string, readonly [Scope, ...Scope[]]>> = {
  design: [
    { value: "culmen", label: "Culmen" },
    { value: "meridian", label: "Meridian" },
    { value: "atlas", label: "Atlas" },
  ],
  platform: [
    { value: "gateway", label: "Gateway" },
    { value: "billing", label: "Billing" },
  ],
  orders: [{ value: "tracking", label: "Order tracking" }],
};

export const nameOf = (scopes: readonly Scope[], value: string) =>
  scopes.find((scope) => scope.value === value)?.label;

export const rows = [
  { name: "Checkout redesign", owner: "Priya", status: "In review", points: 8 },
  { name: "Sidebar keyboard", owner: "Sam", status: "Done", points: 3 },
  { name: "Billing export", owner: "Lee", status: "In progress", points: 5 },
  { name: "Audit log", owner: "Ana", status: "Planned", points: 13 },
];

export const stats = [
  {
    label: "Revenue",
    value: "$45,231",
    note: "+20.1% from last month",
    tone: "positive",
    trend: "up",
  },
  { label: "Active users", value: "2,350", note: "+180 this week", tone: "positive", trend: "up" },
  { label: "Open issues", value: "12", note: "4 need review", tone: "neutral", trend: undefined },
] as const;

export const revenue = [
  { month: "Jan", value: 29400 },
  { month: "Feb", value: 31800 },
  { month: "Mar", value: 30600 },
  { month: "Apr", value: 36200 },
  { month: "May", value: 37650 },
  { month: "Jun", value: 45231 },
];

export const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export const sections = ["Getting started", "Components", "Blocks"];

export const sectionPages = ["Overview", "Installation", "Theming"];
