import "@culmen/css/job-tray.css";
import { describeJobTray } from "@culmen/conformance/job-tray";
import { createJobList } from "@culmen/core/engines/jobs";
import { composeStories } from "@storybook/react-vite";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { expect, onTestFinished, test, vi } from "vitest";
import { commands } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { List, Tray } from "./job-tray.tsx";
import * as stories from "./job-tray.stories.tsx";

describeJobTray(
  ({ class: className, ...props }, container) =>
    mount(<List {...props} className={className} />, container),
  ({ class: className, ...props }, container) =>
    mount(<Tray {...props} className={className} />, container),
);

test("a job tray shows the jobs kept in this browser once it has hydrated", async () => {
  const Story = composeStories(stories).Empty;
  const { html } = await commands.renderStoryOnServer("./job-tray/job-tray.stories.tsx", "Empty");
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const trigger = host.querySelector(".culmen-job-tray__trigger")!;
  expect(trigger.textContent).toBe("Background work");
  localStorage.setItem(
    "culmen-story-jobs",
    JSON.stringify([{ id: "a", title: "Export", status: "failed", startedAt: 1, endedAt: 2 }]),
  );
  const recovered = vi.fn();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const root = await act(async () =>
    hydrateRoot(host, <Story />, { onRecoverableError: recovered }),
  );
  vi.unstubAllGlobals();
  onTestFinished(() => {
    root.unmount();
    host.remove();
    localStorage.removeItem("culmen-story-jobs");
  });
  await expect.poll(() => trigger.textContent).toContain("1 failed");
  expect(host.querySelector(".culmen-job-tray__trigger")).toBe(trigger);
  expect(recovered).not.toHaveBeenCalled();
});

test("a new list takes the place of the old one, also for a job with the same id", async () => {
  const lists = ["Import", "Export"].map((title) => {
    const list = createJobList();
    const job = list.add({ id: "one", title, total: 9 });
    return { list, job };
  });
  const [first, second] = lists as [(typeof lists)[0], (typeof lists)[0]];
  const host = document.body.appendChild(document.createElement("main"));
  const { set, dispose } = mountWith(
    first.list,
    (list) => (
      <>
        <Tray list={list} />
        <List list={list} />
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
  set(second.list);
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
