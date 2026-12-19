import "@culmen/css/checkpoint.css";
import { describeCheckpoint } from "@culmen/conformance/checkpoint";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { Checkpoint } from "./checkpoint.tsx";

describeCheckpoint((props, container) => {
  const dispose = render(() => <Checkpoint onRestore={() => {}} {...props} />, container);
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => dispose());

test("calls onRestore when the restore button is pressed", () => {
  const onRestore = vi.fn();
  dispose = render(
    () => <Checkpoint label="Before the refactor" onRestore={onRestore} />,
    document.body,
  );
  flush();
  document.querySelector<HTMLButtonElement>(".culmen-checkpoint__restore")!.click();
  expect(onRestore).toHaveBeenCalledOnce();
});
