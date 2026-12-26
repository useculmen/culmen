"use client";

import "@culmen/css/job-tray.css";
import { createJobList } from "@culmen/core/engines/jobs";
import { JobTray } from "./index.ts";

const jobs = createJobList();

const exportOrders = () =>
  jobs.run(
    { title: "Export orders" },
    async ({ signal }) => {
      const answer = await fetch("/orders.csv", { signal });
      if (!answer.ok) throw new Error(answer.statusText);
      return URL.createObjectURL(await answer.blob());
    },
    { result: (href) => ({ label: "orders.csv", href, download: "orders.csv" }), retry: true },
  );

export function Example() {
  return (
    <>
      <button type="button" onClick={exportOrders}>
        Export orders
      </button>
      <JobTray list={jobs} />
    </>
  );
}
