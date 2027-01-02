import spec from "@culmen/core/specs/text-area";
import { describe, expect, test, afterEach, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { commandEnter, enterPress, otherEnter } from "./command-enter.ts";
import type { Render } from "./field.ts";
import { describeTextField, type TextFieldContract } from "./text-field.ts";

export interface TextAreaContract extends TextFieldContract {
  rows?: number;
  submitShortcut?: "mod+enter" | null;
  grow?: boolean;
  characterLimit?: number;
  defaultValue?: string;
}

export function describeTextArea(render: Render<TextAreaContract>, { scripted = true } = {}) {
  describeTextField(render, { scripted, spec });

  const disposers: (() => void)[] = [];

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
  });

  describe("TextArea lines", () => {
    test("keeps Enter as a line break inside a form", async () => {
      const form = document.createElement("form");
      let submitted = false;
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        submitted = true;
      });
      document.body.append(form);
      disposers.push(render({ label: "Notes", rows: 3 }, form));
      const area = form.querySelector("textarea")!;
      await userEvent.type(area, "one{Enter}two");
      expect(area.value).toBe("one\ntwo");
      expect(area.rows).toBe(3);
      expect(submitted).toBe(false);
    });

    test.runIf(CSS.supports("field-sizing", "content"))(
      "grows with its text, up to a limit",
      () => {
        const host = document.body.appendChild(document.createElement("div"));
        disposers.push(render({ label: "Notes", grow: true }, host));
        const area = host.querySelector("textarea")!;
        area.style.setProperty("--culmen-text-area-max-height", "200px");
        const heights = [1, 6, 60].map((lines) => {
          area.value = Array.from({ length: lines }, () => "line").join("\n");
          return area.offsetHeight;
        });
        expect(heights[1]).toBeGreaterThan(heights[0]!);
        expect(heights[2]).toBe(200);
      },
    );

    test.runIf(scripted)("counts down, lets text run over and then blocks the form", async () => {
      const form = document.body.appendChild(document.createElement("form"));
      disposers.push(render({ label: "Notes", characterLimit: 5, defaultValue: "ab" }, form));
      const area = form.querySelector("textarea")!;
      const count = form.querySelector(".culmen-text-area__count")!;
      const status = form.querySelector("[role=status]")!;
      expect(area.getAttribute("aria-describedby")).toBe(count.id);
      expect(count.textContent).toBe("3 characters left");
      await userEvent.type(area, "{End}cd");
      await expect.poll(() => count.textContent).toBe("1 character left");
      expect(form.checkValidity()).toBe(true);
      await userEvent.type(area, "efg");
      await expect.poll(() => count.textContent).toBe("2 characters too many");
      expect(area.value).toBe("abcdefg");
      expect(form.checkValidity()).toBe(false);
      expect(status.textContent).toBe("");
      await expect.poll(() => status.textContent, { timeout: 3000 }).toBe("2 characters too many");
      await userEvent.type(area, "{Backspace}{Backspace}");
      await expect.poll(() => form.checkValidity()).toBe(true);
    });

    test.runIf(scripted).each(["disabled", "aria-disabled"])(
      "leaves the submit shortcut to a submit button that is %s",
      async (state) => {
        const form = document.createElement("form");
        const submit = document.createElement("button");
        submit.setAttribute(state, "true");
        submit.addEventListener("click", (event) => event.preventDefault());
        let submitted = false;
        form.addEventListener("submit", (event) => {
          event.preventDefault();
          submitted = true;
        });
        document.body.append(form);
        disposers.push(render({ label: "Notes" }, form));
        form.append(submit);
        await userEvent.type(form.querySelector("textarea")!, `one${commandEnter}`);
        expect(submitted).toBe(false);
      },
    );

    test.runIf(scripted)("submits its form with the command key and Enter only", async () => {
      const form = document.createElement("form");
      const sent: string[] = [];
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        sent.push(form.querySelector("textarea")!.value);
      });
      document.body.append(form);
      disposers.push(render({ label: "Notes" }, form));
      const area = form.querySelector("textarea")!;
      await userEvent.type(area, `one{Enter}two${commandEnter}`);
      expect(sent).toEqual(["one\ntwo"]);
      await userEvent.keyboard(otherEnter);
      area.dispatchEvent(enterPress({ isComposing: true }));
      area.dispatchEvent(enterPress({ shiftKey: true }));
      expect(sent).toHaveLength(1);
      const held = enterPress({ repeat: true });
      area.dispatchEvent(held);
      expect(held.defaultPrevented).toBe(true);
      expect(sent).toHaveLength(1);
    });

    test.runIf(scripted)("leaves the keys alone without a form or a submit shortcut", () => {
      const form = document.createElement("form");
      const submitted = vi.fn((event: Event) => event.preventDefault());
      form.addEventListener("submit", submitted);
      const alone = document.createElement("div");
      document.body.append(form, alone);
      disposers.push(
        render({ label: "Notes", submitShortcut: null }, form),
        render({ label: "Notes" }, alone),
      );
      for (const area of document.querySelectorAll("textarea")) {
        const event = enterPress({});
        area.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
      }
      expect(submitted).not.toHaveBeenCalled();
    });
  });
}
