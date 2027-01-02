import type { ChartRow } from "@culmen/core/chart";

export type Health = "healthy" | "slow" | "failing";

export interface Service {
  id: string;
  name: string;
  health: Health;
  requests: number;
  failed: number;
  usualFailed: number;
  response: number;
  usualResponse: number;
  parts?: readonly Service[];
}

export interface ServiceAlert {
  id: string;
  service: string;
  level: "critical" | "warning";
  title: string;
  description: string;
  since: string;
}

export interface Reading {
  whole: Service;
  services: readonly Service[];
  alerts: readonly ServiceAlert[];
}

export const everyService = "all";

export const limits = { response: 400, failed: 1 };

export const checkedAt = "14:35";

export const healthWords: Record<Health, string> = {
  healthy: "Healthy",
  slow: "Slow",
  failing: "Failing",
};

export const healthTones = {
  healthy: "success",
  slow: "warning",
  failing: "danger",
} as const satisfies Record<Health, string>;

export const ranges = [
  {
    value: "1h",
    label: "1 hour",
    times: "13:40 13:45 13:50 13:55 14:00 14:05 14:10 14:15 14:20 14:25 14:30 14:35".split(" "),
    rise: [0.35, 0.8, 0.95, 1],
  },
  {
    value: "24h",
    label: "24 hours",
    times: "16:00 18:00 20:00 22:00 00:00 02:00 04:00 06:00 08:00 10:00 12:00 14:00".split(" "),
    rise: [1],
  },
  {
    value: "7d",
    label: "7 days",
    times: ["Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu"],
    rise: [0.3],
  },
] as const satisfies readonly {
  value: string;
  label: string;
  times: readonly string[];
  rise: readonly number[];
}[];

export type RangeValue = (typeof ranges)[number]["value"];

export type Range = (typeof ranges)[number];

const wave = [0.96, 1.03, 0.94, 1.05, 1.08, 0.97, 1.02, 0.93, 1.06, 0.98, 1.04, 1];

const path = (range: Range, usual: number, now: number) =>
  range.times.map((_, index) => {
    const rise = range.rise.at(index - range.times.length + range.rise.length) ?? 0;
    const isRising = index >= range.times.length - range.rise.length;
    return usual * wave[index]! + (isRising ? (now - usual) * rise : 0);
  });

export const responseRows = (service: Service, range: Range): ChartRow[] =>
  path(range, service.usualResponse, service.response).map((value, index) => ({
    time: range.times[index],
    response: Math.round(value),
  }));

export const failedRows = (service: Service, range: Range): ChartRow[] =>
  path(range, service.usualFailed, service.failed).map((value, index) => ({
    time: range.times[index],
    failed: Math.round(value * 100) / 100,
  }));

export const requestsPath = (service: Service, range: Range) =>
  path(range, service.requests, service.requests).map(Math.round);

const steady = (
  id: string,
  name: string,
  requests: number,
  failed: number,
  response: number,
  parts?: readonly Service[],
): Service => ({
  id,
  name,
  health: "healthy",
  requests,
  failed,
  usualFailed: failed,
  response,
  usualResponse: response,
  ...(parts ? { parts } : {}),
});

const catalog = steady("catalog", "Catalog", 5120, 0.08, 120, [
  steady("search", "Search", 2310, 0.1, 160),
  steady("pictures", "Pictures", 2810, 0.06, 90),
]);
const accounts = steady("accounts", "Accounts", 640, 0.02, 140);
const cart = steady("cart", "Cart", 980, 0.05, 110);
const wallets = steady("wallets", "Wallets", 190, 0.2, 260);
const cards = steady("cards", "Cards", 870, 0.2, 310);
const payments = steady("payments", "Payments", 1060, 0.2, 300, [cards, wallets]);
const checkout = steady("checkout", "Checkout", 2040, 0.12, 200, [payments, cart]);
const email = steady("email", "Email", 210, 0.1, 240);
const whole = steady(everyService, "All services", 8010, 0.09, 150);

export const calm: Reading = {
  whole,
  services: [checkout, catalog, email, accounts],
  alerts: [],
};

export const incident: Reading = {
  whole: { ...whole, health: "failing", failed: 0.74, response: 290 },
  services: [
    {
      ...checkout,
      health: "failing",
      failed: 2.65,
      response: 620,
      parts: [
        {
          ...payments,
          health: "failing",
          failed: 5.05,
          response: 1090,
          parts: [{ ...cards, health: "failing", failed: 6.1, response: 1280 }, wallets],
        },
        cart,
      ],
    },
    catalog,
    { ...email, health: "slow", response: 520 },
    accounts,
  ],
  alerts: [
    {
      id: "cards-failed",
      service: "cards",
      level: "critical",
      title: "Card payments are failing",
      description: "6.1% of requests failed in the last 5 minutes. The limit is 1%.",
      since: "14:21",
    },
    {
      id: "cards-slow",
      service: "cards",
      level: "critical",
      title: "The card provider answers slowly",
      description: "Half of the requests waited more than a second.",
      since: "14:23",
    },
    {
      id: "email-slow",
      service: "email",
      level: "warning",
      title: "Emails go out late",
      description: "Email takes 520 ms to answer. The limit is 400 ms.",
      since: "13:58",
    },
  ],
};

export const findService = (services: readonly Service[], id: string): Service | undefined => {
  for (const service of services) {
    const found = service.id === id ? service : findService(service.parts ?? [], id);
    if (found) return found;
  }
  return undefined;
};

export const summaryOf = ({ services }: Reading) => {
  const count = (health: Health) => services.filter((service) => service.health === health).length;
  const words = (["failing", "slow"] as const).flatMap((health) =>
    count(health) === 0 ? [] : [`${count(health)} ${health}`],
  );
  return words.length === 0
    ? "Every service is healthy."
    : `Of ${services.length} services, ${words.join(" and ")}.`;
};

const numbers = new Intl.NumberFormat("en-US");

export const requestsText = (value: number) => numbers.format(value);
export const responseText = (value: number) => `${numbers.format(value)} ms`;
export const failedText = (value: number) => `${numbers.format(value)}%`;

export type Load = "ready" | "loading" | "stopped";
