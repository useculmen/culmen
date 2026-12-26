import { expect, test, vi } from "vitest";
import { saveFile } from "./index.ts";

test("saves the file under its name", async () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  saveFile(new Blob(["Order"]), "Orders.csv");
  const link = click.mock.contexts[0] as HTMLAnchorElement;
  expect(link.download).toBe("Orders.csv");
  expect(await (await fetch(link.href)).text()).toBe("Order");
  click.mockRestore();
  URL.revokeObjectURL(link.href);
});
