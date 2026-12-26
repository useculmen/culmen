import "@culmen/css/job-tray.css";
import { describeJobTray } from "@culmen/conformance/job-tray";
import { createJobList } from "@culmen/core/engines/jobs";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { JobTray } from "./job-tray.tsx";

describeJobTray(
  (props, container) => {
    const dispose = render(() => <JobTray.List {...props} />, container);
    flush();
    return dispose;
  },
  (props, container) => {
    const dispose = render(() => <JobTray {...props} />, container);
    flush();
    return dispose;
  },
);

test("a new list takes the place of the old one, also for a job with the same id", async () => {
  const lists = ["Import", "Export"].map((title) => {
    const list = createJobList();
    const job = list.add({ id: "one", title, total: 9 });
    return { list, job };
  });
  const [first, second] = lists as [(typeof lists)[0], (typeof lists)[0]];
  const host = document.body.appendChild(document.createElement("main"));
  const [list, setList] = createSignal(first.list);
  const dispose = render(
    () => (
      <>
        <JobTray list={list()} />
        <JobTray.List list={list()} />
      </>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const names = () =>
    [...host.querySelectorAll(".culmen-job-tray__name")].map(({ textContent }) => textContent);
  const trigger = () => host.querySelector(".culmen-job-tray__trigger")!.textContent;
  await expect.poll(names).toEqual(["Import"]);
  setList(() => second.list);
  await expect.poll(names).toEqual(["Export"]);
  second.job.update({ done: 4 });
  await expect.poll(() => host.textContent).toContain("4 of 9");
  first.job.update({ title: "Old" });
  first.list.add({ title: "Older" });
  second.job.fail();
  await expect.poll(trigger).toContain("1 failed");
  expect(names()).toEqual(["Export"]);
  await expect.poll(() => host.textContent).toContain("Failed");
  host.querySelector<HTMLElement>(".culmen-job-tray__dismiss")!.click();
  await expect.poll(names).toEqual([]);
  expect(first.list.read()).toHaveLength(2);
});
