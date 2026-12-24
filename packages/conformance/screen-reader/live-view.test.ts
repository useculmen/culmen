import { test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { open, press } = useScreenReader();

const start = () =>
  open("components-agents-liveview--page-to-read", "button", "Take over", "button");

test("LiveView lets a person fill in the remote form while its table keeps changing", async () => {
  await start();
  await press("Enter", "You are in control");
  await press("Tab", "Part number", "edit", "required", "VX-2041");
  await press("Tab", "Pieces", "edit", "required");
  await press("1");
  await press("2");
  await press("0");
  await press("Tab", "Delivery", "combo box", "Next week");
  await press("ArrowDown", "Next month");
  await press("Tab", "Call before delivery", "check box", "not checked");
  await press("Space", "checked");
  await press("Tab", "Place order", "button");
  await press("Enter", "Place this order?", "dialog", "Yes, place it", "button");
  await press("Enter", "Order placed for 120 pieces");
});

test("LiveView can be read while the agent works", async () => {
  await start();
  await press("h", "New order", "heading");
  await press("t", "Stock", "table");
});
