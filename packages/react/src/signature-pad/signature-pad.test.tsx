import "@culmen/css/signature-pad.css";
import type { Signature } from "@culmen/core";
import { describeSignaturePad } from "@culmen/conformance/signature-pad";
import { Activity, Profiler, StrictMode, useState } from "react";
import { beforeAll, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mount as mountElement, mountWith } from "../story-support/mount.tsx";
import { SignaturePad } from "./signature-pad.tsx";
import type { SignaturePadProps } from "./types.ts";

describeSignaturePad(({ class: className, ...props }, container) =>
  mountElement(<SignaturePad {...props} className={className} />, container),
);

beforeAll(() => page.viewport(1280, 800));

const mount = (first: Partial<SignaturePadProps>) => {
  const form = document.body.appendChild(document.createElement("form"));
  form.addEventListener("submit", (event) => event.preventDefault());
  const draws = vi.fn();
  const { dispose, set } = mountWith(
    first,
    (props) => (
      <StrictMode>
        <Profiler id="pad" onRender={draws}>
          <SignaturePad label="Signature" name="sign" {...props} />
        </Profiler>
      </StrictMode>
    ),
    form,
  );
  onTestFinished(() => {
    dispose();
    form.remove();
  });
  draws.mockClear();
  const press = (name: string) =>
    userEvent.click([...form.querySelectorAll("button")].find((el) => el.textContent === name)!);
  const text = () => form.querySelector<HTMLInputElement>(".culmen-signature-pad__text");
  const strokes = () =>
    [...form.querySelectorAll(".culmen-signature-pad__ink path")].map((stroke) =>
      stroke.getAttribute("d"),
    );
  const send = (type: string, at: number) => {
    const ink = form.querySelector<SVGSVGElement>(".culmen-signature-pad__ink")!;
    ink.setPointerCapture = () => {};
    const { left, top, width, height } = ink.getBoundingClientRect();
    ink.dispatchEvent(
      new PointerEvent(type, {
        pointerId: 1,
        bubbles: true,
        clientX: left + width * at,
        clientY: top + height / 2,
      }),
    );
  };
  return { form, press, text, strokes, send, set, draws };
};

test("keeps the name field while a given name is cleared and typed again", async () => {
  const { form, text } = mount({ defaultValue: { type: "typed", text: "Ada" } });
  const field = text()!;
  await userEvent.clear(field);
  expect(document.activeElement).toBe(field);
  await userEvent.keyboard("Bo");
  expect(text()).toBe(field);
  expect(String(new FormData(form).get("sign"))).toContain("Bo");
});

test("an empty required pad sends focus to a control the person can see", async () => {
  const { form, press } = mount({ required: true });
  await press("Type instead");
  await press("Draw instead");
  expect(form.checkValidity()).toBe(false);
  form.querySelector<HTMLElement>(".culmen-signature-pad__value")!.focus();
  expect(document.activeElement).toBe(form.querySelector("button"));
});

const drawn: Signature = { type: "drawn", path: "M10 10L50 50" };

test("keeps focus after the only stroke is undone, and stays when a switch is refused", async () => {
  const undone = mount({ defaultValue: drawn });
  await undone.press("Undo");
  expect(document.activeElement).toBe(undone.form.querySelector("button"));
  const refused = mount({ value: drawn, onValueChange: (_value, { cancel }) => cancel() });
  await refused.press("Type instead");
  expect(refused.text()).toBe(null);
});

test("a held Enter switches to typing once and does not submit the form", async () => {
  const { form, text } = mount({});
  const submitted = vi.fn();
  form.addEventListener("submit", submitted);
  form.querySelector("button")!.focus();
  await userEvent.keyboard("{Enter>4/}");
  expect(document.activeElement).toBe(text());
  expect(submitted).not.toHaveBeenCalled();
});

test("a name of only spaces does not count as a signature", async () => {
  const { form, press, text } = mount({ required: true });
  await press("Type instead");
  await userEvent.type(text()!, "  ");
  expect(form.checkValidity()).toBe(false);
  await userEvent.type(text()!, "Ada L");
  expect(text()!.value).toBe("Ada L");
  expect(form.checkValidity()).toBe(true);
});

test("draws a stroke without drawing the component, also when the app draws in between", () => {
  const { strokes, send, set, draws } = mount({ defaultValue: drawn });
  send("pointerdown", 0.25);
  for (let at = 0.3; at < 0.5; at += 0.01) send("pointermove", at);
  expect(draws).not.toHaveBeenCalled();
  const half = strokes()[1];
  expect(half).toMatch(/^M150 100Q/);
  set({ defaultValue: drawn, invalid: true });
  expect(strokes()).toEqual(["M10 10L50 50", half]);
  draws.mockClear();
  send("pointerup", 0.5);
  expect(draws).toHaveBeenCalledOnce();
  expect(strokes()).toEqual([`M10 10L50 50${half}`, null]);
});

test("takes a refused stroke and a refused name away again", async () => {
  const { strokes, send, set, text } = mount({
    defaultValue: drawn,
    onValueChange: (_value, { cancel }) => cancel(),
  });
  send("pointerdown", 0.25);
  send("pointermove", 0.5);
  send("pointerup", 0.5);
  expect(strokes()).toEqual(["M10 10L50 50", null]);
  const given = (value: Signature | null) => set({ value, onValueChange: () => {} });
  given({ type: "typed", text: "Ada" });
  await userEvent.type(text()!, "!");
  expect(text()!.value).toBe("Ada");
  text()!.value = "Bo";
  text()!.dispatchEvent(new InputEvent("input", { bubbles: true }));
  expect(text()!.value).toBe("Ada");
});

test("a reset brings the first signature and its way of signing back", async () => {
  const { form, press, text, strokes } = mount({ defaultValue: drawn });
  await press("Type instead");
  await userEvent.type(text()!, "Ada");
  form.reset();
  await expect.poll(strokes).toEqual(["M10 10L50 50", null]);
  expect(String(new FormData(form).get("sign"))).toContain("M10 10L50 50");
});

const Steps = ({ isKept }: { isKept: boolean }) => {
  const [value, setValue] = useState<Signature | null>(null);
  const [isDone, setDone] = useState(false);
  const pad = (
    <SignaturePad
      label="Signature"
      value={value}
      onValueChange={(next) => {
        setValue(next);
        setDone(true);
      }}
    />
  );
  return (
    <>
      <button type="button" onClick={() => setDone(!isDone)}>
        Step
      </button>
      {isKept ? <Activity mode={isDone ? "hidden" : "visible"}>{pad}</Activity> : !isDone && pad}
    </>
  );
};

test.each([true, false])("lets a stroke and Clear end the step, kept %s", async (isKept) => {
  const failed = vi.fn((event: ErrorEvent) => event.preventDefault());
  window.addEventListener("error", failed);
  const host = document.body.appendChild(document.createElement("main"));
  const dispose = mountElement(<Steps isKept={isKept} />, host);
  onTestFinished(() => {
    window.removeEventListener("error", failed);
    dispose();
    host.remove();
  });
  const inked = () =>
    [...host.querySelectorAll(".culmen-signature-pad__ink path")].filter((path) =>
      path.hasAttribute("d"),
    ).length;
  const step = () => userEvent.click(host.querySelector("button")!);
  const ink = host.querySelector<SVGSVGElement>(".culmen-signature-pad__ink")!;
  ink.setPointerCapture = () => {};
  for (const type of ["pointerdown", "pointerup"])
    ink.dispatchEvent(new PointerEvent(type, { pointerId: 1, bubbles: true }));
  await step();
  expect(inked()).toBe(1);
  await userEvent.click(
    [...host.querySelectorAll("button")].find((el) => el.textContent === "Clear")!,
  );
  await step();
  expect(inked()).toBe(0);
  expect(failed).not.toHaveBeenCalled();
});
