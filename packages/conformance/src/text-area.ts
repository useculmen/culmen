import spec from "@culmen/core/specs/text-area";
import { describe, expect, test, afterEach } from "vitest";
import { userEvent } from "vitest/browser";
import type { Render } from "./field.ts";
import { describeTextField, type TextFieldContract } from "./text-field.ts";

export interface TextAreaContract extends TextFieldContract {
  rows?: number;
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
  });
}
