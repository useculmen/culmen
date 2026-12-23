import "@culmen/tokens/theme.css";
import type { ComponentSpec } from "@culmen/core";
import { renderMarkup } from "@culmen/conformance/markup";
import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import.meta.glob("./*.css", { eager: true });

const specs = import.meta.glob<ComponentSpec>("../../core/src/specs/*.ts", {
  eager: true,
  import: "default",
});

const revealed = {
  board: [".culmen-board__card", ".culmen-board__move"],
  checkpoint: [".culmen-checkpoint", ".culmen-checkpoint__restore"],
  "code-block": [".culmen-code-block", ".culmen-code-block__copy"],
  "dashboard-grid": [".culmen-dashboard-grid__tile", ".culmen-dashboard-grid__menu"],
  "flow-canvas": [".culmen-flow-canvas__node", ".culmen-flow-canvas__menu"],
  "inline-edit": [".culmen-inline-edit__value", ".culmen-inline-edit__icon"],
  "memory-panel": [".culmen-memory-panel__item", ".culmen-memory-panel__forget"],
  "permission-rules": [".culmen-permission-rules__item", ".culmen-permission-rules__remove"],
  "plan-review": [".culmen-plan-review__step", ".culmen-plan-review__comment"],
  reactions: [".culmen-reactions", ".culmen-reactions__add"],
  "query-builder": [".culmen-query-builder__rule", ".culmen-query-builder__remove"],
} as const;

afterEach(async () => {
  document.body.replaceChildren();
  await userEvent.unhover(document.body);
});

test.each(Object.entries(revealed))(
  "%s shows its quiet control on hover and on focus",
  async (name, [area, control]) => {
    document.body.classList.add("culmen");
    const spec = specs[`../../core/src/specs/${name}.ts`]!;
    const host = document.createElement("div");
    document.body.append(host);
    renderMarkup(spec)(
      Object.fromEntries(Object.keys(spec.markup.slots).map((slot) => [slot, "Text"])),
      host,
    );
    const quiet = host.querySelector(control)!;
    const button = quiet.closest("button")!;
    const opacity = () => getComputedStyle(quiet).opacity;
    await expect.poll(opacity).toBe("0");
    await userEvent.hover(host.querySelector(area)!);
    await expect.poll(opacity).toBe("1");
    await userEvent.unhover(host.querySelector(area)!);
    await expect.poll(opacity).toBe("0");
    button.focus();
    await expect.poll(opacity).toBe("1");
    button.blur();
    await expect.poll(opacity).toBe("0");
    if (button.ariaHasPopup) {
      button.ariaExpanded = "true";
      await expect.poll(opacity).toBe("1");
    }
  },
);
