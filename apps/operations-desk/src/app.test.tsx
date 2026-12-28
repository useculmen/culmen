import "@culmen/tokens/theme.css";
import "./app.css";
import { sharedAnnouncer } from "@culmen/core";
import { defineFields, type FormValuesOf } from "@culmen/core/engines/form";
import { createImportSession } from "@culmen/core/engines/import";
import { createJobList } from "@culmen/core/engines/jobs";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import {
  importSamples,
  sampleFile,
  walkImport,
  type ImportSample,
} from "../../../packages/conformance/src/samples/import.ts";
import { screenProblems } from "../../screens.ts";
import { App } from "./app.tsx";
import { createCustomers } from "./desk/customers.ts";
import { createOrderExport } from "./desk/export-orders.ts";
import { sampleOrders, statuses } from "./desk/sample.ts";

let dispose: () => void;

const address = location.href;

const open = (search = "") => {
  history.replaceState(null, "", search || location.pathname);
  dispose = render(() => <App />, document.body.appendChild(document.createElement("div")));
};

const ask = (prompt: string) => page.getByRole("button", { name: prompt }).click();

beforeEach(async () => {
  localStorage.clear();
  document.documentElement.classList.add("culmen");
  await page.viewport(1280, 800);
});

afterEach(() => {
  dispose();
  document.body.replaceChildren();
  history.replaceState(null, "", address);
});

test.for([
  ["the orders", "", "Orders"],
  ["an order", "?page=order/SO-6120", "Order SO-6120"],
  ["the customers", "?page=customers", "Customers"],
  ["a customer", "?page=customer/C-101", "Mona Castillo"],
  ["a missing order", "?page=order/none", "Order not found"],
] as const)("%s fit a desktop and a phone in both modes", async ([, search, heading]) => {
  open(search);
  await expect.element(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  expect(await screenProblems()).toEqual([]);
});

const heard = (what: RegExp) =>
  sharedAnnouncer()
    .history()
    .filter(({ text }) => what.test(text));

const importing = async (file: File, presses: readonly ("next" | "start")[] = []) => {
  await page.getByRole("button", { name: "Import customers" }).click();
  await expect.element(page.getByRole("dialog")).toBeVisible();
  const root = document.querySelector<HTMLElement>(".culmen-data-import")!;
  await walkImport(root, file, presses);
  return root;
};

test("an import and an export go on while the page changes, and each end is said once", async () => {
  open("?page=customers");
  await importing(sampleFile(importSamples.clean), ["next", "start"]);
  const tray = page.getByRole("button", { name: /^Background work/ });
  await expect
    .poll(() => document.querySelector(".culmen-job-tray__trigger")!.textContent)
    .toContain("1 running");
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await page.getByRole("link", { name: "Orders" }).first().click();
  await page.getByRole("button", { name: "Export orders" }).click();
  await page.getByRole("link", { name: "Customers" }).first().click();
  await page.getByRole("searchbox", { name: "Search customers" }).fill("okafor");
  await expect.element(page.getByRole("link", { name: "Okafor Foods" })).toBeVisible();
  await tray.click();
  const file = page.getByRole("link", { name: "orders.csv" });
  await expect.element(file, { timeout: 5000 }).toHaveAttribute("download", "orders.csv");
  const text = await (await fetch((file.element() as HTMLAnchorElement).href)).text();
  expect(text.split("\r\n")).toHaveLength(601);
  const ends = () => [heard(/Import customers\.csv is done/), heard(/Export orders is done/)];
  await expect.poll(() => ends().map(({ length }) => length), { timeout: 10_000 }).toEqual([1, 1]);
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(ends().map(({ length }) => length)).toEqual([1, 1]);
  expect(heard(/rows imported/)).toEqual([]);
}, 20_000);

test.for(Object.entries(importSamples) as [string, ImportSample][])(
  "the import of %s ends on its step and counts",
  async ([, sample]) => {
    open("?page=customers");
    const root = await importing(sampleFile(sample));
    const find = (part: string) => root.querySelector(`.culmen-data-import__${part}`);
    await expect
      .poll(() => root.dataset["step"] === "match" || find("missing"), { timeout: 5000 })
      .toBeTruthy();
    if (root.dataset["step"] === "match")
      await page.getByRole("button", { name: "Continue" }).click();
    await expect.poll(() => root.dataset["step"]).toBe(sample.step);
    if (sample.step !== "fix") {
      await expect.poll(() => find("missing")).not.toBeNull();
      return;
    }
    const numbers = (part: string) =>
      [...root.querySelectorAll(`.culmen-data-import__${part}`)].map(({ textContent }) =>
        parseInt(textContent!, 10),
      );
    const { rows, wrong, formulas } = sample;
    await expect.poll(() => numbers("count")).toEqual([rows - wrong, ...(wrong ? [wrong] : [])]);
    expect(numbers("summary")).toEqual(formulas ? [formulas] : []);
  },
);

test("an imported customer replaces the sample one on its page and on its orders", async () => {
  open("?page=customers");
  const content =
    "Name,Email,Phone,Country,Yearly spend,Customer since\nCastillo Outdoor,mona.castillo@example.com,020 555,India,900,2024-03-09\n";
  await importing(sampleFile({ name: "customers.csv", content }), ["next", "start"]);
  await expect
    .element(page.getByRole("dialog").getByText("1 row updated"), { timeout: 5000 })
    .toBeVisible();
  await userEvent.keyboard("{Escape}");
  await page.getByRole("searchbox", { name: "Search customers" }).fill("mona.castillo@");
  await page.getByRole("link", { name: "Castillo Outdoor" }).click();
  for (const text of ["Fairview", "020 555", "India", "$900.00", "Mar 9, 2024"])
    await expect.element(page.getByRole("definition").getByText(text)).toBeVisible();
  expect(await screenProblems()).toEqual([]);
  await page.getByRole("grid").or(page.getByRole("table")).getByRole("link").first().click();
  await expect.element(page.getByRole("heading", { level: 1, name: /^Order SO-/ })).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Castillo Outdoor" })).toBeVisible();
});

test("customers keep what a row leaves out, and never share a number or an email", async () => {
  const { all, save } = createCustomers();
  const before = all().length;
  const mona = { name: "Mona Castillo", email: "mona.castillo@example.com" };
  expect(
    await save([
      { ...mona, phone: "020 555", spend: 900, joined: "2024-03-09" },
      { name: "Okafor Foods", email: "ada@okafor.example", number: "0012" },
    ]),
  ).toEqual({ updated: 1, refused: [] });
  expect(
    await save([
      { ...mona, country: "India" },
      { name: "Okafor", email: "new@okafor.example", number: "0012" },
      { name: "Lin Studio", email: "ada@okafor.example", number: "0013" },
      { name: "Somebody", email: mona.email, number: "0014" },
    ]),
  ).toEqual({
    updated: 2,
    refused: [{ row: 3, message: "This email belongs to customer C-101." }],
  });
  flush();
  expect(all()[0]).toEqual({
    ...mona,
    id: "C-101",
    city: "Fairview",
    phone: "020 555",
    country: "India",
    spend: 900,
    joined: "2024-03-09",
  });
  expect(all().slice(before)).toEqual([
    { id: "0012", name: "Okafor", email: "new@okafor.example", city: "" },
    { id: "0013", name: "Lin Studio", email: "ada@okafor.example", city: "" },
  ]);
});

const orderFields = defineFields([
  { name: "id", label: "Order", type: "text" },
  { name: "customer", label: "Customer", type: "text" },
  { name: "status", label: "Status", type: "choice", options: statuses },
  { name: "placed", label: "Placed", type: "date" },
  { name: "total", label: "Total", type: "number" },
]);

test("the export keeps text that looks like a formula as text, and imports back unchanged", async () => {
  const names = ["=1+1", "+49 30", "-5", "@home", '5" Pipes, Łódź', "Mona"];
  const orders = sampleOrders()
    .slice(0, names.length)
    .map((order, at) => ({
      ...order,
      customer: names[at]!,
      total: at === 0 ? -12.5 : order.total,
    }));
  const orderExport = createOrderExport(createJobList());
  onTestFinished(orderExport.close);
  const file = await (await fetch(await orderExport.start(orders))).blob();
  expect([...new Uint8Array(await file.arrayBuffer()).slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const lines = (await file.text()).split("\r\n");
  expect(lines[1]).toContain(`"'=1+1"`);
  expect(lines[1]).toContain('"-12.5"');
  const back: FormValuesOf<typeof orderFields>[] = [];
  const session = createImportSession<typeof orderFields>(() => ({
    label: "Orders",
    fields: orderFields,
    onImport: (rows) => void back.push(...rows),
  }));
  onTestFinished(session.connect());
  await session.choose(new File([file], "orders.csv"));
  await session.next();
  await session.start();
  expect(back).toEqual(
    orders.map(({ id, customer, status, placed, total }) => ({
      id,
      customer,
      status,
      placed,
      total,
    })),
  );
});

test("the file of an export goes when its job is dismissed or the page leaves", async () => {
  const revoke = vi.spyOn(URL, "revokeObjectURL");
  onTestFinished(() => revoke.mockRestore());
  const revoked = () => revoke.mock.calls.map(([href]) => href);
  const jobs = createJobList();
  const orderExport = createOrderExport(jobs);
  const [first, second] = await Promise.all([orderExport.start([]), orderExport.start([])]);
  expect(revoked()).toEqual([]);
  jobs.dismiss(jobs.read().find(({ result }) => result?.href === first)!.id);
  expect(revoked()).toEqual([first]);
  orderExport.close();
  expect(revoked()).toEqual([first, second]);
  const late = await orderExport.start([]);
  expect(revoked()).toEqual([first, second, late]);
  open();
  await page.getByRole("button", { name: "Export orders" }).click();
  await page.getByRole("button", { name: /^Background work/ }).click();
  const link = page.getByRole("link", { name: "orders.csv" });
  await expect.element(link, { timeout: 5000 }).toBeVisible();
  const { href } = link.element() as HTMLAnchorElement;
  dispose();
  expect(revoked()).toContain(href);
});

test("Enter on an order number opens the order, and Back returns to the list", async () => {
  open();
  const cell = page.getByRole("gridcell", { name: "SO-6120" });
  await expect.element(cell).toBeVisible();
  await expect.element(page.getByRole("heading", { level: 1, name: "Orders" })).toHaveFocus();
  (cell.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("heading", { name: "Order SO-6120" })).toHaveFocus();
  history.back();
  await expect.element(page.getByRole("heading", { level: 1, name: "Orders" })).toHaveFocus();
});

const changesOf = () => page.getByRole("region", { name: "Order history" });

test("the assistant suggests packers, and the person keeps one from its order", async () => {
  open();
  await page.getByRole("button", { name: "Assistant" }).click();
  await ask("Find a packer for the late orders");
  await expect.element(page.getByText(/Suggested changes: 2/).first()).toBeVisible();
  await page.getByRole("grid").getByRole("link").first().click();
  const packer = page.getByRole("definition").filter({ hasText: "Nobody yet" });
  await expect.element(packer).toBeVisible();
  await page.getByRole("button", { name: "Keep: Packer" }).click();
  await expect.element(changesOf().getByText(/^Packer changed from empty to/)).toBeVisible();
  await expect.element(changesOf().getByText("Desk assistant")).toBeVisible();
  await expect.element(packer).not.toBeInTheDocument();
  await expect.element(page.getByRole("heading", { level: 1 })).toHaveFocus();
});

test("no email goes out until the person allows it", async () => {
  open();
  await page.getByRole("button", { name: "Assistant" }).click();
  await ask("Email the customers of late orders");
  await page.getByRole("button", { name: "Deny" }).click();
  await expect.element(page.getByText("I did not send any email.").last()).toBeVisible();
  const prompt = page.getByRole("textbox", { name: "Message the assistant" });
  await expect.element(prompt).toHaveFocus();
  await prompt.fill("Email the customers of late orders");
  await userEvent.keyboard("{Enter}");
  await page.getByRole("button", { name: "Allow" }).click();
  await expect.element(page.getByText(/^I wrote to the customers of/).last()).toBeVisible();
  await page.getByRole("grid").getByRole("link").first().click();
  await expect.element(page.getByText("The assistant wrote to the customer")).toBeVisible();
});

const writeToCustomer = async () => {
  open();
  await page.getByRole("button", { name: "Assistant" }).click();
  await ask("Email the customers of late orders");
  await page.getByRole("button", { name: "Allow" }).click();
  await expect.element(page.getByText(/^I wrote to the customers of/).last()).toBeVisible();
  await page.getByRole("grid").getByRole("link").first().click();
};

test("an email is undone before it leaves, and can wait longer", async () => {
  await writeToCustomer();
  const timeline = page.getByRole("log", { name: "Timeline" });
  const request = page.getByRole("group", { name: "Emails of this request" });
  await expect.element(timeline.getByRole("status").getByText(/^[45] minutes left/)).toBeVisible();
  await timeline.getByRole("button", { name: "More time" }).click();
  await expect.element(timeline.getByRole("status").getByText(/^9 minutes left/)).toBeVisible();
  await expect
    .element(request.getByRole("status").getByText(/^All 5 can be undone · 4 minutes left/))
    .toBeVisible();
  await timeline.getByRole("button", { name: "Undo", exact: true }).click();
  await expect
    .element(timeline.getByRole("status").getByText(/^Undone · The email was not sent/))
    .toBeVisible();
  await expect
    .element(request.getByRole("status").getByText(/^4 of 5 can still be undone/))
    .toBeVisible();
});

test("one press undoes every email of a request that has not left", async () => {
  await writeToCustomer();
  const timeline = page.getByRole("log", { name: "Timeline" });
  const request = page.getByRole("group", { name: "Emails of this request" });
  await timeline.getByRole("button", { name: "More time" }).click();
  await expect.element(timeline.getByRole("status").getByText(/^9 minutes left/)).toBeVisible();
  await request.getByRole("button", { name: "Undo", exact: true }).click();
  const late = Date.now() + 5 * 60_000;
  const clock = vi.spyOn(Date, "now").mockReturnValue(late);
  await expect
    .element(request.getByRole("status").getByText(/^1 of 5 undone · Too late to undo since/))
    .toBeVisible();
  await expect
    .element(timeline.getByRole("status").getByText(/^Undone · The email was not sent/))
    .toBeVisible();
  clock.mockRestore();
  expect(await screenProblems()).toEqual([]);
});

test("an undo that reaches the server too late says that the email had left", async () => {
  await writeToCustomer();
  const timeline = page.getByRole("log", { name: "Timeline" });
  const undo = timeline.getByRole("button", { name: "Undo", exact: true });
  await expect.element(undo).toBeVisible();
  await undo.click();
  await expect.element(timeline.getByRole("status").getByText(/^Undoing/)).toBeVisible();
  const late = Date.now() + 5 * 60_000;
  const clock = vi.spyOn(Date, "now").mockReturnValue(late);
  await expect
    .element(
      timeline
        .getByRole("status")
        .getByText(/^Not undone · Too late to undo since .* · The email had already left/),
    )
    .toBeVisible();
  await expect.element(undo).toHaveAttribute("aria-disabled", "true");
  clock.mockRestore();
});

test("an order goes through its steps, and the focus stays on the page", async () => {
  open("?page=order/SO-6120");
  await page.getByRole("button", { name: "Mark as shipped" }).click();
  await expect.element(page.getByText("Status changed from Packed to Shipped")).toBeVisible();
  await expect.element(page.getByRole("heading", { name: "Order SO-6120" })).toHaveFocus();
  await expect.element(page.getByRole("button", { name: "Cancel order" })).not.toBeInTheDocument();
});

test("a restored status is back on the order and stays in its history", async () => {
  open("?page=order/SO-6120");
  const restore = changesOf().getByRole("button", { name: /^Restore/ });
  await page.getByRole("button", { name: "Mark as shipped" }).click();
  await restore.first().click();
  const dialog = page.getByRole("alertdialog");
  await expect.element(dialog.getByText("Status goes back to Packed.")).toBeVisible();
  await dialog.getByRole("button", { name: "Restore" }).click();
  await expect.element(page.getByRole("button", { name: "Mark as shipped" })).toBeVisible();
  await expect
    .element(changesOf().getByText("Status changed from Shipped to Packed"))
    .toBeVisible();
  await expect.element(changesOf().getByText(/^Went back on the change of/)).toBeVisible();
  expect(changesOf().getByText("You", { exact: true }).elements()).toHaveLength(2);
  expect(await screenProblems()).toEqual([]);
});

test("the assistant opens the list without taking the focus from the prompt", async () => {
  open("?page=order/SO-6120");
  await page.getByRole("button", { name: "Assistant" }).click();
  const prompt = page.getByRole("textbox", { name: "Message the assistant" });
  await prompt.fill("Show the late orders");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("heading", { level: 1, name: "Orders" })).toBeVisible();
  await expect.element(prompt).toHaveFocus();
});

test("the person sees how the assistant arranged the orders, and undoes it", async () => {
  open();
  await page.getByRole("button", { name: "Assistant" }).click();
  await ask("Show the late orders");
  const review = page.getByRole("region", { name: "1 change to review" });
  await expect.element(review.getByRole("deletion")).toHaveTextContent("All orders");
  await expect.element(review.getByRole("insertion")).toHaveTextContent("Late");
  expect(await screenProblems()).toEqual([]);
  await review.getByRole("button", { name: "Undo: View" }).click();
  await expect
    .element(page.getByRole("button", { name: "All orders" }))
    .toHaveAttribute("aria-pressed", "true");
  await expect.element(page.getByRole("region", { name: "Nothing left to review" })).toHaveFocus();
  await userEvent.tab();
  await expect.element(page.getByText("Nothing left to review")).not.toBeInTheDocument();
});

test("the bell counts what is unread and opens the order that a notification is about", async () => {
  open("?page=customers");
  await page.getByRole("button", { name: "Notifications: 2 unread" }).click();
  await page.getByRole("link", { name: /has a payment that failed/ }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: /^Order / })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Notifications: 1 unread" })).toBeVisible();
  await page.getByRole("button", { name: "Notifications: 1 unread" }).click();
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect.element(page.getByRole("dialog", { name: "Notifications" })).toBeVisible();
  expect(await screenProblems()).toEqual([]);
  await expect.poll(() => document.querySelector(".culmen-notification-center__count")).toBeNull();
});
