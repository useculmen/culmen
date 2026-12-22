import spec from "@culmen/core/specs/text-area";
import { describe, expect, test, afterEach } from "vitest";
import { userEvent } from "vitest/browser";
import type { Render } from "./field.ts";
import { describeTextField, type TextFieldContract } from "./text-field.ts";

export interface TextAreaContract extends TextFieldContract {
  rows?: number;
  submitShortcut?: "mod+enter";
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
        disposers.push(render({ label: "Notes", submitShortcut: "mod+enter" }, form));
        form.append(submit);
        await userEvent.type(form.querySelector("textarea")!, "one{Control>}{Enter}{/Control}");
        expect(submitted).toBe(false);
      },
    );

    test.runIf(scripted)("submits its form with the submit shortcut", async () => {
      const form = document.createElement("form");
      const sent: string[] = [];
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        sent.push(form.querySelector("textarea")!.value);
      });
      document.body.append(form);
      disposers.push(render({ label: "Notes", submitShortcut: "mod+enter" }, form));
      const area = form.querySelector("textarea")!;
      await userEvent.type(area, "one{Enter}two{Control>}{Enter}{/Control}");
      await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
      expect(sent).toEqual(["one\ntwo", "one\ntwo"]);
    });
  });
}
