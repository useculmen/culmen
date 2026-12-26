import type { JobContext, JobList } from "@culmen/core/engines/jobs";
import type { Order } from "./sample.ts";

const formulaStart = /^[=+\-@\t\r]/;

const guarded = (value: string | number) =>
  typeof value === "string" && formulaStart.test(value) ? `'${value}` : String(value);

const cell = (value: string | number) => `"${guarded(value).replaceAll('"', '""')}"`;

const lineOf = ({ id, customer, status, placed, total }: Order) =>
  [id, customer, status, placed, total].map(cell).join(",");

const writeFile = async (orders: readonly Order[], { report, signal }: JobContext) => {
  const lines = ["Order,Customer,Status,Placed,Total"];
  for (let at = 0; at < orders.length; at += 50) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    signal.throwIfAborted();
    lines.push(...orders.slice(at, at + 50).map(lineOf));
    report({ done: Math.min(at + 50, orders.length) });
  }
  return URL.createObjectURL(new Blob(["\uFEFF", lines.join("\r\n")], { type: "text/csv" }));
};

export function createOrderExport(jobs: JobList) {
  const links = new Map<string, string>();
  let isOpen = true;
  const release = () => {
    const kept = new Set(isOpen ? jobs.read().map(({ id }) => id) : []);
    for (const [id, href] of links)
      if (!kept.has(id)) {
        URL.revokeObjectURL(href);
        links.delete(id);
      }
  };
  jobs.subscribe(release);
  return {
    start: (orders: readonly Order[]) => {
      const id = crypto.randomUUID();
      return jobs.run(
        { id, title: "Export orders", unit: "rows", total: orders.length, leaves: "lost" },
        (context) => writeFile(orders, context),
        {
          result: (href) => {
            links.set(id, href);
            return { label: "orders.csv", href, download: "orders.csv" };
          },
        },
      );
    },
    close: () => {
      isOpen = false;
      release();
    },
  };
}
