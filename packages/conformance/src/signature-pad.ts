import type { Signature } from "@culmen/core";
import spec from "@culmen/core/specs/signature-pad";
import { describeStatic, type StaticContract } from "./static.ts";
import { describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

export interface SignaturePadContract extends StaticContract<typeof spec> {
  label: string;
  description?: string;
  error?: string;
  name?: string;
  value?: Signature | null;
  defaultValue?: Signature | null;
  onValueChange?: (value: Signature | null) => void;
}

export type Render = (props: SignaturePadContract, container: HTMLElement) => () => void;

const ink = () => document.querySelector<SVGSVGElement>(".culmen-signature-pad__ink")!;
const strokes = () => ink().querySelector("path")!.getAttribute("d")?.match(/M/g)?.length ?? 0;
const button = (name: string) => page.getByRole("button", { name });

const send = (type: string, at: number, pointerId = 1) => {
  ink().setPointerCapture = () => {};
  const box = ink().getBoundingClientRect();
  ink().dispatchEvent(
    new PointerEvent(type, {
      pointerId,
      isPrimary: pointerId === 1,
      bubbles: true,
      clientX: box.left + box.width * at,
      clientY: box.top + box.height / 2,
    }),
  );
};

const draw = (from: number, to: number) => {
  send("pointerdown", from);
  send("pointermove", (from + to) / 2);
  send("pointermove", to);
  send("pointerup", to);
};

export function describeSignaturePad(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(spec, render, {
    label: "Signature",
    description: "Sign with a finger, pen or mouse.",
    error: "Sign to go on.",
  } as SignaturePadContract);

  describe.runIf(scripted)("SignaturePad", () => {
    test("keeps each stroke in one coordinate space, and undoes and clears them", async () => {
      const onValueChange = vi.fn();
      mount({ onValueChange });
      expect(button("Undo").query()).toBe(null);
      draw(0.25, 0.5);
      expect(onValueChange.mock.lastCall![0]).toEqual({
        type: "drawn",
        path: expect.stringMatching(/^M150 100Q.*L300 100$/),
      });
      draw(0.6, 0.8);
      expect(strokes()).toBe(2);
      expect(ink().getAttribute("aria-label")).toBe("Signature, signed");
      await userEvent.click(button("Undo"));
      expect(strokes()).toBe(1);
      await userEvent.click(button("Clear"));
      expect(strokes()).toBe(0);
      expect(onValueChange.mock.lastCall![0]).toBe(null);
      expect(document.activeElement).toBe(button("Type instead").element());
    });

    test("takes a typed name instead, by keyboard alone", async () => {
      const onValueChange = vi.fn();
      mount({ onValueChange });
      await userEvent.tab();
      await userEvent.keyboard("{Enter}Ada");
      expect(onValueChange.mock.lastCall![0]).toEqual({ type: "typed", text: "Ada" });
      await userEvent.click(button("Draw instead"));
      expect(onValueChange.mock.lastCall![0]).toBe(null);
      expect(strokes()).toBe(0);
    });

    test("submits a picture, blocks an empty required one and resets", async () => {
      const form = document.body.appendChild(document.createElement("form"));
      mount({ name: "signature", required: true }, form);
      expect(form.checkValidity()).toBe(false);
      draw(0.2, 0.4);
      expect(form.checkValidity()).toBe(true);
      expect(new FormData(form).get("signature")).toMatch(/^<svg .*<path d="M/);
      form.reset();
      await expect.poll(strokes).toBe(0);
    });

    test("stays as given while controlled", () => {
      mount({ value: { type: "drawn", path: "M1 1L9 9" } });
      draw(0.2, 0.4);
      expect(strokes()).toBe(1);
    });

    test("draws nothing while disabled", () => {
      const onValueChange = vi.fn();
      mount({ disabled: true, onValueChange });
      draw(0.2, 0.4);
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("follows one finger, and drops a stroke the browser takes over", () => {
      const onValueChange = vi.fn();
      mount({ onValueChange });
      send("pointerdown", 0.25);
      const line = ink().innerHTML;
      send("pointerdown", 0.9, 2);
      send("pointermove", 0.95, 2);
      send("pointercancel", 0.95, 2);
      send("pointerup", 0.95, 2);
      expect(ink().innerHTML).toBe(line);
      expect(onValueChange).not.toHaveBeenCalled();
      send("pointermove", 0.5);
      send("pointercancel", 0.5);
      send("pointerup", 0.5);
      expect(onValueChange).not.toHaveBeenCalled();
      draw(0.25, 0.5);
      expect(onValueChange.mock.lastCall![0].path).toMatch(/^M150 100[^M]*L300 100$/);
    });
  });
}
