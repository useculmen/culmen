import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import { describeIconButton, iconSprite } from "@culmen/conformance/icon-button";
import { closeIcon } from "@culmen/icons";
import { Activity, StrictMode, useState } from "react";
import { flushSync } from "react-dom";
import { expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import { IconProvider } from "../icon/icon.tsx";
import { mount } from "../story-support/mount.tsx";
import { IconButton } from "./icon-button.tsx";

const shown = () => document.querySelector(".culmen-tooltip:popover-open")?.textContent;

describeIconButton(({ class: className, ...props }, container) =>
  mount(
    <IconProvider sprite={iconSprite}>
      <IconButton {...props} className={className} />
    </IconProvider>,
    container,
  ),
);

test("a render with a new ref keeps the wait for the tooltip", async () => {
  const container = document.body.appendChild(document.createElement("main"));
  let renderAgain: (() => void) | undefined;
  const Toolbar = () => {
    const [count, setCount] = useState(0);
    renderAgain = () => flushSync(() => setCount(count + 1));
    return <IconButton icon={closeIcon} aria-label="Close" tooltip="Close it" ref={() => {}} />;
  };
  const dispose = mount(
    <StrictMode>
      <Toolbar />
    </StrictMode>,
    container,
  );
  await userEvent.hover(container.querySelector("button")!);
  renderAgain?.();
  await expect.poll(shown, { timeout: 3000 }).toBe("Close it");
  dispose();
  container.remove();
});

test("shows its name when it has the focus from the start, and not after it was hidden", async () => {
  const container = document.body.appendChild(document.createElement("main"));
  let setMode: ((mode: "visible" | "hidden") => void) | undefined;
  const Panel = () => {
    const [mode, set] = useState<"visible" | "hidden">("visible");
    setMode = (next) => flushSync(() => set(next));
    return (
      <Activity mode={mode}>
        <IconButton icon={closeIcon} aria-label="Close" autoFocus />
      </Activity>
    );
  };
  await commands.movePointerAway();
  await userEvent.keyboard("{Tab}");
  const dispose = mount(<Panel />, container);
  await expect.poll(shown).toBe("Close");
  setMode?.("hidden");
  await expect.poll(shown).toBeUndefined();
  await expect.poll(() => document.activeElement).toBe(document.body);
  setMode?.("visible");
  await new Promise((resolve) => setTimeout(resolve, 800));
  expect(shown()).toBeUndefined();
  dispose();
  container.remove();
});
