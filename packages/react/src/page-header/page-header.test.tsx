import "@culmen/css/action-group.css";
import "@culmen/css/page-header.css";
import { describePageHeader } from "@culmen/conformance/page-header";
import { StrictMode, type ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, expect, onTestFinished, test, vi } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { ActionGroup } from "../action-group/index.ts";
import { PageHeader } from "./page-header.tsx";

let dispose: (() => void) | undefined;

afterEach(() => {
  goTo(opened);
  dispose?.();
  dispose = undefined;
  document.body.replaceChildren();
});

const newHost = () => document.body.appendChild(document.createElement("div"));

const show = (element: ReactNode) => {
  dispose?.();
  document.body.replaceChildren();
  dispose = mount(element, newHost());
};

const box = (part: string) =>
  document.querySelector(`.culmen-page-header__${part}`)!.getBoundingClientRect();
const middle = (part: string) => box(part).top + box(part).height / 2;

const title = () => document.querySelector("h1")!;
const focused = () => document.activeElement;
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
const opened = location.href;
const goTo = (path: string) => history.pushState(null, "", path);

test("leaves focus alone on the page the browser opened, also when its title loads late", async () => {
  const changing = mountWith(
    "Invoice",
    (name) => (
      <>
        <button type="button">Elsewhere</button>
        <PageHeader title={name} />
      </>
    ),
    newHost(),
  );
  dispose = changing.dispose;
  await settle();
  changing.set("Invoice 1042");
  await settle();
  expect(focused()).toBe(document.body);
});

test("moves focus to the title of the next page", async () => {
  show(<PageHeader title="Customers" />);
  await expect.poll(focused).toBe(title());
  expect(title().getAttribute("tabindex")).toBe("-1");
});

test("moves focus when the title changes with the address, and not when only the title does", async () => {
  const changing = mountWith(
    "Invoices",
    (name) => (
      <>
        <button type="button">Elsewhere</button>
        <PageHeader title={name} />
      </>
    ),
    newHost(),
  );
  dispose = changing.dispose;
  await settle();
  const button = document.querySelector("button")!;
  button.focus();
  changing.set("Invoices (3)");
  await settle();
  expect(focused()).toBe(button);
  goTo("/invoices/1042");
  changing.set("Invoice 1042");
  await settle();
  expect(focused()).toBe(title());
});

test("does not take focus while the person types", async () => {
  const changing = mountWith(
    "Untitled",
    (name) => (
      <>
        <input aria-label="Name" />
        <PageHeader title={name} />
      </>
    ),
    newHost(),
  );
  dispose = changing.dispose;
  const field = document.querySelector("input")!;
  field.focus();
  await settle();
  goTo("/report");
  changing.set("Report");
  await settle();
  expect(focused()).toBe(field);
  field.hidden = true;
  goTo("/report/2");
  changing.set("Report 2");
  await settle();
  expect(focused()).toBe(title());
});

test("leaves focus alone with focus off", async () => {
  show(<PageHeader title="Invoices" focus={false} />);
  await settle();
  expect(focused()).toBe(document.body);
});

test("writes the tab's title only when given, and takes it back", () => {
  const before = document.title;
  show(<PageHeader title="Invoices" />);
  expect(document.title).toBe(before);
  show(<PageHeader title="Invoices" documentTitle="Invoices · Billing" />);
  expect(document.title).toBe("Invoices · Billing");
  show(<PageHeader title="Customers" />);
  expect(document.title).toBe(before);
});

test("draws only the parts it is given, with the actions last", () => {
  show(
    <PageHeader title="Invoices" description={false} status="" actions={<button>Send</button>} />,
  );
  const header = document.querySelector("header")!;
  expect([...header.children].map((child) => child.className)).toEqual([
    "culmen-page-header__heading",
    "culmen-page-header__actions",
  ]);
  expect(title().parentElement!.children).toHaveLength(1);
});

test("moves no focus when a server's page hydrates, also in StrictMode", async () => {
  const page = (
    <StrictMode>
      <PageHeader title="Invoices" />
    </StrictMode>
  );
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = renderToString(page);
  const reports = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
  const root = hydrateRoot(host, page);
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(focused()).toBe(document.body);
  expect(reports.flatMap((spy) => spy.mock.calls.map(String))).toEqual([]);
  root.unmount();
  vi.restoreAllMocks();
});

test("in StrictMode moves focus once for each new page", async () => {
  const focus = vi.spyOn(HTMLElement.prototype, "focus");
  show(
    <StrictMode>
      <PageHeader title="Customers" />
    </StrictMode>,
  );
  await settle();
  expect(focused()).toBe(title());
  expect(focus).toHaveBeenCalledTimes(1);
  vi.restoreAllMocks();
});

test("its tab title wins over one that React drew earlier in the head", async () => {
  show(
    <>
      <title>Help center</title>
    </>,
  );
  onTestFinished(dispose!);
  dispose = mount(<PageHeader title="Invoices" documentTitle="Invoices · Billing" />, newHost());
  await expect.poll(() => document.title).toBe("Invoices · Billing");
});

test("keeps the folded actions beside the title on a phone, and the children under both", () => {
  show(
    <main style={{ inlineSize: "22rem" }}>
      <PageHeader
        title="Orders"
        description="Twelve wait for a label."
        start={<button type="button">Back</button>}
        actions={
          <ActionGroup
            actions={[
              { value: "import", label: "Import" },
              { value: "export", label: "Export" },
              { value: "new", label: "New order", primary: true },
            ]}
          />
        }
      >
        <input aria-label="Find an order" />
      </PageHeader>
    </main>,
  );
  expect(middle("actions")).toBeCloseTo(middle("heading"), 0);
  expect(middle("start")).toBeCloseTo(middle("heading"), 0);
  expect(box("description").top).toBeGreaterThanOrEqual(box("actions").bottom);
  expect(box("content").top).toBeGreaterThanOrEqual(box("description").bottom);
  expect(document.querySelector(".culmen-action-group__more")!.checkVisibility()).toBe(true);
});

describePageHeader(({ class: className, ...props }, container) =>
  mount(<PageHeader {...props} className={className} />, container),
);
