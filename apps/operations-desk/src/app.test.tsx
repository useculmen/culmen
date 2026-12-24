import "@culmen/tokens/theme.css";
import "./app.css";
import { render } from "@solidjs/web";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { screenProblems } from "../../screens.ts";
import { App } from "./app.tsx";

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

test("Enter on an order number opens the order, and Back returns to the list", async () => {
  open();
  const cell = page.getByRole("gridcell", { name: "SO-6120" });
  await expect.element(cell).toBeVisible();
  (cell.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("heading", { name: "Order SO-6120" })).toHaveFocus();
  history.back();
  await expect.element(page.getByRole("heading", { level: 1, name: "Orders" })).toHaveFocus();
});

test("the assistant suggests packers, and the person keeps one from its order", async () => {
  open();
  await page.getByRole("button", { name: "Assistant" }).click();
  await ask("Find a packer for the late orders");
  await expect.element(page.getByText(/Suggested changes: 2/).first()).toBeVisible();
  await page.getByRole("grid").getByRole("link").first().click();
  const packer = page.getByRole("definition").filter({ hasText: "Nobody yet" });
  await expect.element(packer).toBeVisible();
  await page.getByRole("button", { name: "Keep: Packer" }).click();
  await expect.element(page.getByText(/^Packer changed to/)).toBeVisible();
  await expect.element(page.getByText("Suggested by the assistant")).toBeVisible();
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
  await expect.element(page.getByText(/^I emailed the customers of/).last()).toBeVisible();
  await page.getByRole("grid").getByRole("link").first().click();
  await expect.element(page.getByText("The assistant emailed the customer")).toBeVisible();
});

test("an order goes through its steps, and the focus stays on the page", async () => {
  open("?page=order/SO-6120");
  await page.getByRole("button", { name: "Mark as shipped" }).click();
  await expect.element(page.getByText("Status changed to Shipped")).toBeVisible();
  await expect.element(page.getByRole("heading", { name: "Order SO-6120" })).toHaveFocus();
  await expect.element(page.getByRole("button", { name: "Cancel order" })).not.toBeInTheDocument();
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
