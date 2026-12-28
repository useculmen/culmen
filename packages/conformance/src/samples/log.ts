import type { LogLevel, LogLine } from "@culmen/core";

const escape = "\u001B[";

const kinds: readonly [LogLevel, string, (index: number) => string][] = [
  ["info", "api", (index) => `GET /orders/${4000 + index} 200 in ${12 + (index % 40)} ms`],
  ["info", "api", (index) => `GET /customers?page=${index % 9} 200 in ${20 + (index % 31)} ms`],
  ["debug", "worker", (index) => `Picked up job ${index} from the invoices queue`],
  [
    "info",
    "worker",
    (index) => `${escape}32mSent${escape}0m invoice ${index} to accounts@example.com`,
  ],
  [
    "warn",
    "database",
    (index) =>
      `Slow query took ${1200 + (index % 700)} ms: select orders.id, orders.total, customers.name from orders join customers on customers.id = orders.customer_id where orders.paid = false order by orders.created_at desc limit 200`,
  ],
  ["info", "api", (index) => `POST /orders 201 in ${31 + (index % 25)} ms`],
  ["trace", "database", (index) => `Connection ${index % 16} returned to the pool`],
  [
    "error",
    "worker",
    (index) =>
      `PaymentTimeout: the bank did not answer job ${index} within 30 seconds\n    at charge (src/payments/charge.ts:48:11)\n    at runJob (src/worker/run.ts:112:5)\n    at async drain (src/worker/queue.ts:27:3)`,
  ],
];

const order = [0, 1, 2, 3, 0, 5, 4, 2, 3, 1, 6, 0, 5, 7, 2, 3, 1, 0, 6];

const startedAt = Date.UTC(2027, 0, 14, 9, 41, 3, 120);

export const logLine = (index: number): LogLine => {
  const [level, source, text] = kinds[order[index % order.length]!]!;
  return {
    id: String(index),
    time: new Date(startedAt + index * 137).toISOString(),
    level,
    source,
    text: text(index),
  };
};

export const logLines = (from: number, count: number): LogLine[] =>
  Array.from({ length: count }, (_, at) => logLine(from + at));

export const serverLog = logLines(0, 38);

export const longLog = logLines(0, 50_000);

export const buildLog: LogLine[] = [
  "Cloning the repository",
  "Installing 812 packages",
  `${escape}33mWARN${escape}0m 2 packages are out of date`,
  "Building 36 packages",
  `${escape}1;32mDONE${escape}0m in 4.2 s`,
].map((text, index) => ({ id: String(index), text }));

export const logStep = { every: 400, lines: 4, most: 2000 };
