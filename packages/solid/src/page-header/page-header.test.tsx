import "@culmen/css/action-group.css";
import "@culmen/css/page-header.css";
import { describePageHeader } from "@culmen/conformance/page-header";
import { render, type JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vitest";
import { ActionGroup } from "../action-group/action-group.tsx";
import { PageHeader } from "./page-header.tsx";

let unmount: (() => void) | undefined;

afterEach(() => {
  goTo(opened);
  unmount?.();
  unmount = undefined;
  document.body.replaceChildren();
});

const show = (element: () => JSX.Element) => {
  unmount?.();
  document.body.replaceChildren();
  unmount = render(element, document.body);
  flush();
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
  const [name, setName] = createSignal("Invoice");
  show(() => (
    <>
      <button type="button">Elsewhere</button>
      <PageHeader title={name()} />
    </>
  ));
  await settle();
  setName("Invoice 1042");
  flush();
  await settle();
  expect(focused()).toBe(document.body);
});

test("moves focus to the title of the next page", async () => {
  show(() => <PageHeader title="Customers" />);
  await expect.poll(focused).toBe(title());
  expect(title().getAttribute("tabindex")).toBe("-1");
});

test("moves focus when the title changes with the address, and not when only the title does", async () => {
  const [name, setName] = createSignal("Invoices");
  show(() => (
    <>
      <button type="button">Elsewhere</button>
      <PageHeader title={name()} />
    </>
  ));
  await settle();
  const button = document.querySelector("button")!;
  button.focus();
  setName("Invoices (3)");
  flush();
  await settle();
  expect(focused()).toBe(button);
  goTo("/invoices/1042");
  setName("Invoice 1042");
  flush();
  await settle();
  expect(focused()).toBe(title());
});

test("does not take focus while the person types", async () => {
  const [name, setName] = createSignal("Untitled");
  show(() => (
    <>
      <input aria-label="Name" />
      <PageHeader title={name()} />
    </>
  ));
  const field = document.querySelector("input")!;
  field.focus();
  await settle();
  goTo("/report");
  setName("Report");
  flush();
  await settle();
  expect(focused()).toBe(field);
  field.hidden = true;
  goTo("/report/2");
  setName("Report 2");
  flush();
  await settle();
  expect(focused()).toBe(title());
});

test("leaves focus alone with focus off", async () => {
  show(() => <PageHeader title="Invoices" focus={false} />);
  await settle();
  expect(focused()).toBe(document.body);
});

test("writes the tab's title only when given, and takes it back", () => {
  const before = document.title;
  show(() => <PageHeader title="Invoices" />);
  expect(document.title).toBe(before);
  show(() => <PageHeader title="Invoices" documentTitle="Invoices · Billing" />);
  expect(document.title).toBe("Invoices · Billing");
  show(() => <PageHeader title="Customers" />);
  expect(document.title).toBe(before);
});

test("draws only the parts it is given, with the actions last", () => {
  show(() => (
    <PageHeader title="Invoices" description={false} status="" actions={<button>Send</button>} />
  ));
  const header = document.querySelector("header")!;
  expect([...header.children].map((child) => child.className)).toEqual([
    "culmen-page-header__heading",
    "culmen-page-header__actions",
  ]);
  expect(title().parentElement!.children).toHaveLength(1);
});

test("keeps the folded actions beside the title on a phone, and the children under both", () => {
  show(() => (
    <main style={{ "inline-size": "22rem" }}>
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
    </main>
  ));
  expect(middle("actions")).toBeCloseTo(middle("heading"), 0);
  expect(middle("start")).toBeCloseTo(middle("heading"), 0);
  expect(box("description").top).toBeGreaterThanOrEqual(box("actions").bottom);
  expect(box("content").top).toBeGreaterThanOrEqual(box("description").bottom);
  expect(document.querySelector(".culmen-action-group__more")!.checkVisibility()).toBe(true);
});

describePageHeader((props, container) => {
  const dispose = render(() => <PageHeader {...props} />, container);
  flush();
  return dispose;
});
