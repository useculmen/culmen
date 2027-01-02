import "@culmen/tokens/theme.css";
import "./app.css";
import { defineFields, type FormValuesOf } from "@culmen/core/engines/form";
import { createImportSession } from "@culmen/core/engines/import";
import { createJobList } from "@culmen/core/engines/jobs";
import { openApp } from "@culmen/test";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import {
  importSamples,
  sampleFile,
  type ImportSample,
} from "../../../packages/conformance/src/samples/import.ts";
import { screenProblems } from "../../screens.ts";
import { App } from "./app.tsx";
import { createCustomers } from "./desk/customers.ts";
import { createOrderExport } from "./desk/export-orders.ts";
import { sampleOrders, statuses } from "./desk/sample.ts";

const open = (at = "") => openApp((root) => render(() => <App />, root), { at });

test.for([
  ["the orders", "", "Orders"],
  ["an order", "?page=order/SO-6120", "Order SO-6120"],
  ["the customers", "?page=customers", "Customers"],
  ["a customer", "?page=customer/C-101", "Mona Castillo"],
  ["a missing order", "?page=order/none", "Order not found"],
] as const)("%s fit a desktop and a phone in both modes", async ([, search, heading]) => {
  await (await open(search)).isOn(heading);
  expect(await screenProblems()).toEqual([]);
});

const choose = async (sample: Pick<ImportSample, "name" | "content">) => {
  const person = await open("?page=customers");
  await person.press("Import customers");
  await person.enter({ "CSV, TSV or .xlsx file": sampleFile(sample) });
  return person;
};

test("an import and an export go on while the page changes, and each end is said once", async () => {
  const person = await choose(importSamples.clean);
  await person.press("Continue");
  const tray = page.getByRole("button", { name: /^Background work/, includeHidden: true });
  await Promise.all([
    expect.poll(() => tray.element().textContent, { interval: 20 }).toContain("1 running"),
    person.press("Import 2 rows"),
  ]);
  await person.close();
  await person.in("Main").press("Orders");
  await person.press("Export orders");
  await person.in("Main").press("Customers");
  await person.enter({ "Search customers": "okafor" });
  await person.sees("Okafor Foods");
  await person.press(/^Background work/);
  await person.sees("orders.csv");
  const file = page.getByRole("link", { name: "orders.csv" }).element() as HTMLAnchorElement;
  expect((await (await fetch(file.href)).text()).split("\r\n")).toHaveLength(601);
  expect(file.download).toBe("orders.csv");
  await person.hears(/Import customers\.csv is done/);
  await person.hears(/Export orders is done/);
  await person.hasNotHeard(/rows imported/);
}, 20_000);

const counted = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

test.for(Object.entries(importSamples) as [string, ImportSample][])(
  "the import of %s ends on its step and counts",
  async ([, sample]) => {
    const { step, wrong, formulas } = sample;
    const person = await choose(sample);
    if (step === "file") return person.sees(/has no rows|is never closed/);
    await person.press("Continue");
    if (step === "match") return person.sees(/^Match a column to/);
    await person.sees(counted(sample.rows - wrong, "row is ready", "rows are ready"));
    if (wrong) await person.sees(counted(wrong, "row has a problem", "rows have a problem"));
    else await person.doesNotSee(/rows? (has|have) a problem/);
    if (formulas) await person.sees(new RegExp(`^${formulas} cells? starts? like a formula`));
    else await person.doesNotSee(/like a formula/);
  },
);

test("an imported customer replaces the sample one on its page and on its orders", async () => {
  const content =
    "Name,Email,Phone,Country,Yearly spend,Customer since\nCastillo Outdoor,mona.castillo@example.com,020 555,India,900,2024-03-09\n";
  const person = await choose({ name: "customers.csv", content });
  await person.press("Continue");
  await person.press("Import 1 row");
  await person.sees("1 row updated");
  await person.close();
  await person.enter({ "Search customers": "mona.castillo@" });
  await person.press("Castillo Outdoor");
  await person.reads({
    City: "Fairview",
    Phone: "020 555",
    Country: "India",
    "Yearly spend": "$900.00",
    "Customer since": "Mar 9, 2024",
  });
  expect(await screenProblems()).toEqual([]);
  await person.press("SO-6120");
  await person.isOn("Order SO-6120");
  await person.reads({ Name: "Castillo Outdoor" });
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
  const person = await open();
  await person.press("Export orders");
  await person.press(/^Background work/);
  await person.sees("orders.csv");
  const { href } = page.getByRole("link", { name: "orders.csv" }).element() as HTMLAnchorElement;
  person.leave();
  expect(revoked()).toContain(href);
});

const firstLate = () => {
  const today = new Date().toISOString().slice(0, 10);
  return sampleOrders().find(
    ({ packer, status, shipBy }) => !packer && status === "To pack" && shipBy < today,
  )!.id;
};

test("Enter on an order number opens the order, and Back returns to the list", async () => {
  const person = await open();
  await person.isOn("Orders");
  await person.press("SO-6120");
  await person.isOn("Order SO-6120");
  history.back();
  await person.isOn("Orders");
});

const askAssistant = async (prompt: string) => {
  const person = await open();
  await person.press("Assistant");
  await person.press(prompt);
  return person;
};

test("the assistant suggests packers, and the person keeps one from its order", async () => {
  const person = await askAssistant("Find a packer for the late orders");
  await person.sees(/Suggested changes: 2/);
  await person.press(firstLate());
  await person.reads({ Packer: "Nobody yet" });
  await person.press("Keep: Packer");
  await person
    .in("Order history")
    .in(/Packer changed from empty to/)
    .sees("Desk assistant", /^(Lena Fischer|Omar Haddad)$/);
  await person.reads({ Packer: /^(Lena Fischer|Omar Haddad)$/ });
  await person.isOn(/^Order SO-/);
});

test("no email goes out until the person allows it", async () => {
  const person = await askAssistant("Email the customers of late orders");
  await person.answer("Deny");
  await person.sees("I did not send any email.");
  await person.isOn("Message the assistant");
  await person.ask("Email the customers of late orders");
  await person.answer("Allow");
  await person.sees(/^I wrote to the customers of/);
  await person.press(firstLate());
  await person.sees("The assistant wrote to the customer");
});

const writeToCustomer = async () => {
  const person = await askAssistant("Email the customers of late orders");
  await person.answer("Allow");
  await person.sees(/^I wrote to the customers of/);
  await person.press(firstLate());
  return { timeline: person.in("Timeline"), request: person.in("Emails of this request") };
};

test("an email is undone before it leaves, and can wait longer", async () => {
  const { timeline, request } = await writeToCustomer();
  await timeline.sees(/^[45] minutes left/);
  await timeline.press("More time");
  await timeline.sees(/^9 minutes left/);
  await request.sees(/^All 5 can be undone · 4 minutes left/);
  await timeline.press("Undo");
  await timeline.sees(/^Undone · The email was not sent/);
  await request.sees(/^4 of 5 can still be undone/);
});

const fiveMinutesLater = () => {
  const late = Date.now() + 5 * 60_000;
  const clock = vi.spyOn(Date, "now").mockReturnValue(late);
  onTestFinished(() => clock.mockRestore());
};

const whenPressed = (run: () => void) => window.addEventListener("click", run, { once: true });

test("one press undoes every email of a request that has not left", async () => {
  const { timeline, request } = await writeToCustomer();
  await timeline.press("More time");
  await timeline.sees(/^9 minutes left/);
  whenPressed(fiveMinutesLater);
  await request.press("Undo");
  await request.sees(/^1 of 5 undone · Too late to undo since/);
  await timeline.sees(/^Undone · The email was not sent/);
  expect(await screenProblems()).toEqual([]);
});

test("an undo that reaches the server too late says that the email had left", async () => {
  const { timeline } = await writeToCustomer();
  whenPressed(fiveMinutesLater);
  await timeline.press("Undo");
  await timeline.sees(/^Not undone · Too late to undo since .* · The email had already left/);
  await timeline.cannotPress("Undo");
});

test("an order goes through its steps, and the focus stays on the page", async () => {
  const person = await open("?page=order/SO-6120");
  await person.press("Mark as shipped");
  await person.in("Order history").in("Status changed from Packed to Shipped").sees("You");
  await person.isOn("Order SO-6120");
  await person.doesNotSee("Cancel order");
});

test("a restored status is back on the order and stays in its history", async () => {
  const person = await open("?page=order/SO-6120");
  const past = person.in("Order history");
  await person.press("Mark as shipped");
  await past.in(/Status changed from Packed to Shipped/).press(/^Restore/);
  await person.sees("Status goes back to Packed.");
  await person.press("Restore");
  await person.sees("Mark as shipped");
  await past.sees(/^Went back on the change of/);
  await past.in("Status changed from Shipped to Packed").sees("You");
  await past.in("Status changed from Packed to Shipped").sees("You");
  expect(await screenProblems()).toEqual([]);
});

test("the assistant opens the list without taking the focus from the prompt", async () => {
  const person = await open("?page=order/SO-6120");
  await person.press("Assistant");
  await person.ask("Show the late orders");
  await expect.element(page.getByRole("heading", { level: 1, name: "Orders" })).toBeVisible();
  await person.isOn("Message the assistant");
});

test("the person sees how the assistant arranged the orders, and undoes it", async () => {
  const person = await askAssistant("Show the late orders");
  await expect.element(page.getByRole("deletion")).toHaveTextContent("All orders");
  await expect.element(page.getByRole("insertion")).toHaveTextContent("Late");
  expect(await screenProblems()).toEqual([]);
  await person.press("Undo: View");
  await person.reads({ "All orders": "on" });
  await person.isOn("Nothing left to review");
  await userEvent.tab();
  await person.doesNotSee("Nothing left to review");
});

test("the bell counts what is unread and opens the order that a notification is about", async () => {
  const person = await open("?page=customers");
  await person.press("Notifications: 2 unread");
  await person.press(/^SO-\d+ has a payment that failed/);
  await person.isOn(/^Order SO-/);
  await person.press("Notifications: 1 unread");
  await person.press("Mark all as read");
  expect(await screenProblems()).toEqual([]);
  await person.close();
  await person.isOn(/^Notifications$/);
});
