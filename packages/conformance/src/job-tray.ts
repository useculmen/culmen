import { sharedAnnouncer } from "@culmen/core";
import { createOperator } from "@culmen/core/engines/bridge";
import { createJobList, type Job, type JobList } from "@culmen/core/engines/jobs";
import spec from "@culmen/core/specs/job-tray";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export const jobFixture: readonly Job[] = [
  {
    id: "import",
    title: "Import customers.csv",
    status: "running",
    done: 300,
    total: 1200,
    unit: "rows",
    startedAt: 1,
    canCancel: true,
  },
  {
    id: "export",
    title: "Export orders",
    status: "failed",
    startedAt: 1,
    error: "The server did not answer.",
    canRetry: true,
  },
];

export type JobTrayContract = Omit<StaticContract<typeof spec>, "children"> & {
  list?: JobList;
  jobs?: readonly Job[];
  onCancel?: (id: string) => void;
  onRetry?: (id: string) => void;
  onDismiss?: (id: string) => void;
  onClear?: () => void;
  label?: string;
  empty?: string;
  headingLevel?: 2 | 3;
  defaultOpen?: boolean;
  operator?: ReturnType<typeof createOperator>;
};

export type Render = (props: JobTrayContract, container: HTMLElement) => () => void;

const ignore = () => {};

const settled = () => new Promise<void>((resolve) => setTimeout(resolve, 20));

const itemOf = (title: string) =>
  [...document.querySelectorAll<HTMLElement>(".culmen-job-tray__item")].find(
    (item) => item.querySelector(".culmen-job-tray__name")!.textContent === title,
  )!;

const titles = () =>
  [...document.querySelectorAll(".culmen-job-tray__name")].map(({ textContent }) => textContent);

const press = (name: string) => page.getByRole("button", { name, exact: true });

const trigger = () => document.querySelector<HTMLElement>(".culmen-job-tray__trigger")!;

const summary = () => trigger().querySelector(".culmen-visually-hidden")!.textContent;

const spoken = () =>
  sharedAnnouncer()
    .history()
    .map(({ text }) => text);

const said = () => spoken().filter((text) => /Price list|3 jobs ended/.test(text));

const later = <T = void>() => {
  const { promise, resolve, reject } = Promise.withResolvers<T>();
  return { work: () => promise, resolve, reject };
};

export function describeJobTray(render: Render, renderTray?: Render) {
  const mount = describeStatic(
    spec,
    renderTray
      ? (props: JobTrayContract, container) =>
          render(
            {
              jobs: jobFixture,
              onCancel: ignore,
              onRetry: ignore,
              onDismiss: ignore,
              onClear: ignore,
              ...props,
            },
            container,
          )
      : render,
    {},
    renderMarkup(spec),
  );

  describe("JobTray", () => {
    test("says in words what ended and how far the rest is", () => {
      mount();
      expect(itemOf("Export orders").textContent).toContain("Failed");
      const bar = itemOf("Import customers.csv").querySelector('[role="progressbar"]')!;
      expect(bar.getAttribute("aria-valuetext")).toBe("300 of 1,200 rows");
    });

    test("keeps a long title and its buttons inside a narrow list", () => {
      const root = mount();
      root.style.inlineSize = "16rem";
      for (const name of root.querySelectorAll(".culmen-job-tray__name"))
        name.textContent = "x".repeat(200);
      expect(root.scrollWidth).toBe(root.clientWidth);
    });
  });

  if (!renderTray) return;

  const disposers: (() => void)[] = [];
  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
  });

  const show = (props: JobTrayContract, draw = render) => {
    document.body.classList.add("culmen");
    const host = document.body.appendChild(document.createElement("main"));
    const dispose = draw(props, host);
    disposers.push(dispose);
    return dispose;
  };

  describe("JobTray in the header", () => {
    test("counts what runs and what failed, and never opens by itself", async () => {
      const list = createJobList();
      show({ list }, renderTray);
      expect(summary()).toBe("Background work");
      const job = list.add({ title: "Import" });
      list.add({ title: "Export" }).fail();
      await expect.poll(summary).toBe("Background work: 1 running, 1 failed, 1 new");
      expect(
        [...document.querySelectorAll(".culmen-job-tray__count")].map((count) => count.textContent),
      ).toEqual(["1", "1"]);
      await expect.element(press("Background work: 1 running, 1 failed, 1 new")).toBeVisible();
      job.finish();
      await expect.poll(summary).toBe("Background work: 1 failed, 2 new");
      expect(document.querySelector(".culmen-job-tray__list")).toBeNull();
    });

    test("opens a named list, marks what ended as seen and closes back to the button", async () => {
      const list = createJobList();
      list.add({ title: "Export" }).finish({ label: "orders.csv", href: "/orders.csv" });
      show({ list }, renderTray);
      expect(list.summary().unseen).toBe(1);
      await userEvent.click(trigger());
      await expect.element(page.getByRole("dialog", { name: "Background work" })).toBeVisible();
      await expect.poll(() => list.summary().unseen).toBe(0);
      await expect
        .element(page.getByRole("link", { name: "orders.csv" }))
        .toHaveAttribute("href", "/orders.csv");
      await expectNoAxeViolations();
      list.add({ title: "Import" }).finish();
      await expect.poll(() => list.summary().unseen).toBe(0);
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => document.activeElement).toBe(trigger());
      list.add({ title: "Report" }).finish();
      await settled();
      expect(list.summary().unseen).toBe(1);
    });

    test("jobs go on when the tray unmounts, and no guard is left behind", async () => {
      const add = vi.spyOn(globalThis, "addEventListener");
      const remove = vi.spyOn(globalThis, "removeEventListener");
      onTestFinished(() => void vi.restoreAllMocks());
      const calls = (spy: typeof add) =>
        spy.mock.calls.filter(([type]) => type === "beforeunload").length;
      const list = createJobList();
      const { work, resolve } = later();
      const dispose = show({ list }, renderTray);
      await settled();
      expect(calls(add)).toBe(0);
      const running = list.run({ title: "Import", leaves: "lost" }, work);
      expect(calls(add)).toBe(1);
      expect(calls(remove as never)).toBe(0);
      disposers.splice(disposers.indexOf(dispose), 1);
      dispose();
      expect(calls(remove as never)).toBe(1);
      resolve();
      await running;
      expect(list.read()[0]!.status).toBe("done");
    });

    test("two trays say one ending once, and several endings in one line", async () => {
      const list = createJobList();
      show({ list }, renderTray);
      show({ list });
      await settled();
      const job = list.add({ title: "Price list", total: 9 });
      job.update({ done: 3 });
      job.finish();
      await expect.poll(said, { timeout: 12_000 }).toEqual(["Price list is done"]);
      const failing = list.add({ title: "A" });
      for (const title of ["B", "C"]) list.add({ title }).finish();
      failing.fail("Offline");
      await expect
        .poll(() => said(), { timeout: 12_000 })
        .toEqual(["Price list is done", "3 jobs ended. 1 failed"]);
    });
  });

  describe("JobTray.List behavior", () => {
    test("cancels once, says so, and shows work that finishes anyway as done", async () => {
      const list = createJobList();
      const { work, resolve } = later();
      const running = list.run({ title: "Import" }, work);
      show({ list });
      await userEvent.click(press("Cancel Import"));
      await expect.poll(() => itemOf("Import").textContent).toContain("Canceling");
      const cancel = press("Cancel Import");
      await expect.element(cancel).toHaveAttribute("aria-disabled", "true");
      expect(document.activeElement).toBe(cancel.element());
      resolve();
      await running;
      await expect.poll(() => itemOf("Import").textContent).toContain("Done");
      await expect.poll(() => document.activeElement).toBe(press("Dismiss Import").element());
    });

    test("tries failed work again in the same row", async () => {
      const list = createJobList();
      const work = vi
        .fn<() => Promise<void>>()
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce();
      await list
        .run({ title: "Export" }, work, { retry: true, error: () => "Offline" })
        .catch(() => {});
      show({ list });
      expect(itemOf("Export").textContent).toContain("Offline");
      await userEvent.click(press("Try again: Export"));
      await expect.poll(() => itemOf("Export").textContent).toContain("Done");
      expect(work).toHaveBeenCalledTimes(2);
      expect(titles()).toEqual(["Export"]);
    });

    test("a row that leaves hands its focus to the next one, then to the title", async () => {
      const list = createJobList();
      for (const [index, title] of ["C", "B", "A"].entries()) {
        const job = list.add({ id: title, title });
        await new Promise((resolve) => setTimeout(resolve, index + 2));
        job.finish();
      }
      show({ list });
      expect(titles()).toEqual(["A", "B", "C"]);
      press("Dismiss B").element().focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => document.activeElement).toBe(press("Dismiss C").element());
      list.dismiss("C");
      await expect.poll(() => document.activeElement).toBe(press("Dismiss A").element());
      await userEvent.click(press("Clear finished"));
      await expect
        .poll(() => document.activeElement?.className)
        .toContain("culmen-job-tray__title");
      expect(document.body.textContent).toContain("Nothing is running.");
    });

    test("keeps focus on a button of a row that moves", async () => {
      const list = createJobList();
      list.add({ id: "old", title: "Old" }).finish();
      const job = list.add({ id: "new", title: "New" });
      show({ list });
      press("Dismiss Old").element().focus();
      await new Promise((resolve) => setTimeout(resolve, 5));
      job.finish();
      await expect.poll(() => titles()).toEqual(["New", "Old"]);
      list.add({ id: "more", title: "More" });
      await expect.poll(() => titles()).toEqual(["More", "New", "Old"]);
      expect(document.activeElement).toBe(press("Dismiss Old").element());
    });

    test("sixty updates change one row and touch no other", async () => {
      const list = createJobList();
      list.add({ id: "a", title: "A", total: 100, done: 1 });
      const job = list.add({ id: "b", title: "B", total: 100, done: 1 });
      show({ list });
      const changed = new Set<Element | null>();
      const observer = new MutationObserver((records) => {
        for (const { target } of records)
          changed.add(
            (target instanceof Element ? target : target.parentElement)!.closest("li") ?? null,
          );
      });
      observer.observe(document.querySelector(".culmen-job-tray")!, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
      for (let done = 2; done <= 61; done += 1) {
        job.update({ done });
        await Promise.resolve();
      }
      await expect.poll(() => itemOf("B").textContent).toContain("61 of 100");
      observer.disconnect();
      expect([...changed]).toEqual([itemOf("B")]);
    });

    test("done never shows more than the total", async () => {
      const list = createJobList();
      const job = list.add({ title: "Import", total: 100, unit: "rows" });
      show({ list });
      job.update({ done: 140 });
      await expect
        .poll(() => itemOf("Import").querySelector('[role="progressbar"]')!.ariaValueNow)
        .toBe("100");
      expect(itemOf("Import").textContent).toContain("100 rows");
    });

    test("asks the app about the jobs of a server", async () => {
      const calls = { onCancel: vi.fn(), onRetry: vi.fn(), onDismiss: vi.fn(), onClear: vi.fn() };
      show({ jobs: jobFixture, ...calls });
      await userEvent.click(press("Cancel Import customers.csv"));
      await userEvent.click(press("Try again: Export orders"));
      expect(calls.onCancel).toHaveBeenCalledExactlyOnceWith("import");
      expect(calls.onRetry).toHaveBeenCalledExactlyOnceWith("export");
      await userEvent.click(press("Dismiss Export orders"));
      expect(calls.onDismiss).toHaveBeenCalledExactlyOnceWith("export");
      await expect.poll(titles).toEqual(["Import customers.csv"]);
    });

    test("offers no button that the app does not answer", () => {
      show({ jobs: jobFixture });
      expect(document.querySelector(".culmen-job-tray__dismiss")).toBeNull();
      expect(document.querySelector(".culmen-job-tray__clear")).toBeNull();
    });

    test("never links to an address that runs code", () => {
      show({
        jobs: [
          {
            id: "a",
            title: "A",
            status: "done",
            startedAt: 1,
            result: { label: "File", href: "javascript:alert(1)" },
          },
        ],
      });
      expect(document.querySelector("a")).toBeNull();
      expect(itemOf("A").textContent).toContain("File");
    });

    test("an agent reads the jobs and presses nothing", async () => {
      const operator = createOperator();
      onTestFinished(operator.destroy);
      const list = createJobList();
      list.add({ id: "a", title: "Import", canCancel: true });
      show({ list, operator });
      await expect
        .poll(() =>
          operator
            .agent({ id: "x" })
            .tools()
            .map(({ name }) => name),
        )
        .toContain("readJobs");
      await expect
        .poll(() => press("Cancel Import").element().hasAttribute("data-agent-hidden"))
        .toBe(true);
    });
  });
}
