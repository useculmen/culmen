import "@culmen/css/checkpoint.css";
import { describeCheckpoint } from "@culmen/conformance/checkpoint";
import { expect, test, vi } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Checkpoint } from "./checkpoint.tsx";

describeCheckpoint(({ class: className, ...props }, container) =>
  mount(<Checkpoint onRestore={() => {}} {...props} className={className} />, container),
);

test("calls onRestore when the restore button is pressed", () => {
  const onRestore = vi.fn();
  const dispose = mount(
    <Checkpoint label="Before the refactor" onRestore={onRestore} />,
    document.body,
  );
  document.querySelector<HTMLButtonElement>(".culmen-checkpoint__restore")!.click();
  expect(onRestore).toHaveBeenCalledOnce();
  dispose();
});
