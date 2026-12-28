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

interface Revealed {
  spec?: string;
  adds?: string;
  focus?: string;
}

const option = (classes: string) =>
  `<button class="${classes}" type="button" aria-haspopup="menu"></button>`;

const gridTools = {
  spec: "data-grid",
  adds: `${option("culmen-data-grid__menu")}<div class="culmen-data-grid__resize"></div>`,
};

const tableTools = {
  spec: "data-table",
  adds: `${option("culmen-button culmen-icon-button culmen-data-table__column-options")}<span class="culmen-data-table__resize"></span>`,
};

const revealed: Record<string, readonly [string, string, Revealed?]> = {
  board: [".culmen-board__card", ".culmen-board__move"],
  chart: [
    ".culmen-chart",
    ".culmen-chart__quiet",
    {
      adds: '<button type="button" class="culmen-button culmen-icon-button culmen-chart__quiet" aria-haspopup="menu" aria-expanded="false">Save</button>',
    },
  ],
  checkpoint: [".culmen-checkpoint", ".culmen-checkpoint__restore"],
  "code-block": [".culmen-code-block", ".culmen-code-block__copy"],
  "dashboard-grid": [".culmen-dashboard-grid__tile", ".culmen-dashboard-grid__menu"],
  "data-grid options": [".culmen-data-grid__header", ".culmen-data-grid__menu", gridTools],
  "data-grid edge": [
    ".culmen-data-grid__header",
    ".culmen-data-grid__resize",
    { ...gridTools, focus: ".culmen-data-grid__menu" },
  ],
  "data-table options": [".culmen-table__header", ".culmen-data-table__column-options", tableTools],
  "data-table edge": [
    ".culmen-table__header",
    ".culmen-data-table__resize",
    { ...tableTools, focus: ".culmen-data-table__column-options" },
  ],
  "field-list": [".culmen-field-list__row", ".culmen-field-list__menu"],
  "flow-canvas": [".culmen-flow-canvas__node", ".culmen-flow-canvas__menu"],
  "inline-edit": [".culmen-inline-edit__value", ".culmen-inline-edit__icon"],
  "change-history": [".culmen-change-history__entry", ".culmen-change-history__restore"],
  "job-tray": [".culmen-job-tray__item:last-child", ".culmen-job-tray__dismiss"],
  "notification-center": [".culmen-notification-center__item", ".culmen-notification-center__read"],
  "memory-panel": [".culmen-memory-panel__item", ".culmen-memory-panel__forget"],
  "access-list": [
    ".culmen-access-list__item:has(.culmen-access-list__remove)",
    ".culmen-access-list__remove",
  ],
  "permission-rules": [".culmen-permission-rules__item", ".culmen-permission-rules__remove"],
  "plan-review": [".culmen-plan-review__step", ".culmen-plan-review__comment"],
  reactions: [".culmen-reactions", ".culmen-reactions__add"],
  "query-builder": [".culmen-query-builder__rule", ".culmen-query-builder__remove"],
};

afterEach(async () => {
  document.body.replaceChildren();
  await userEvent.unhover(document.body);
});

test.each(Object.entries(revealed))(
  "%s shows its quiet control on hover and on focus",
  async (name, [area, control, { spec: named = name, adds = "", focus } = {}]) => {
    document.body.classList.add("culmen");
    const spec = specs[`../../core/src/specs/${named}.ts`]!;
    const host = document.createElement("div");
    document.body.append(host);
    renderMarkup(spec)(
      Object.fromEntries(Object.keys(spec.markup.slots).map((slot) => [slot, "Text"])),
      host,
    );
    host.querySelector(area)!.insertAdjacentHTML("beforeend", adds);
    const quiet = host.querySelector(control)!;
    const button = (focus ? host.querySelector(focus)! : quiet).closest("button")!;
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
    if (!focus && button.ariaHasPopup) {
      button.ariaExpanded = "true";
      await expect.poll(opacity).toBe("1");
    }
  },
);
