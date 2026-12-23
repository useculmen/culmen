import spec from "@culmen/core/specs/rating";
import { describeStatic, type StaticContract } from "./static.ts";
import { describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface RatingContract extends StaticContract<typeof spec> {
  label: string;
  description?: string;
  error?: string;
  name?: string;
  max?: number;
  readOnly?: boolean;
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
}

export type Render = (props: RatingContract, container: HTMLElement) => () => void;

const stars = () => [...document.querySelectorAll<HTMLInputElement>(".culmen-rating__star")];
const picked = () => stars().find((star) => star.checked)?.value;
const color = (star: Element) => getComputedStyle(star, "::before").backgroundColor;
const filled = () => {
  const style = getComputedStyle(stars()[0]!);
  const probe = document.body.appendChild(document.createElement("i"));
  probe.style.color = style.getPropertyValue("--culmen-rating-fill");
  const fill = getComputedStyle(probe).color;
  probe.remove();
  return stars().filter((star) => color(star) === fill).length;
};

export function describeRating(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(spec, render, {
    label: "Score",
    description: "How was it?",
    error: "Pick a score.",
    name: "score",
  } as RatingContract);

  describe("Rating stars", () => {
    test("names the group and each star", () => {
      const root = mount();
      expect(root.getAttribute("role")).toBe("radiogroup");
      expect(document.getElementById(root.getAttribute("aria-labelledby")!)!.textContent).toBe(
        "Score",
      );
      expect(stars().map((star) => star.getAttribute("aria-label"))).toEqual([
        "1 star",
        "2 stars",
        "3 stars",
        "4 stars",
        "5 stars",
      ]);
    });

    test("fills every star up to the picked one", async () => {
      mount();
      await commands.movePointerAway();
      await expect.poll(filled).toBe(0);
      stars()[2]!.click();
      await expect.poll(filled).toBe(3);
    });

    test.runIf(server.browser === "chromium")("previews the score under the pointer", async () => {
      mount();
      stars()[3]!.click();
      await userEvent.hover(stars()[1]!);
      await expect.poll(filled).toBe(2);
      await commands.movePointerAway();
      await expect.poll(filled).toBe(4);
    });

    test("moves with the arrow keys and submits the score", async () => {
      const form = document.body.appendChild(document.createElement("form"));
      mount({ required: true }, form);
      expect(form.checkValidity()).toBe(false);
      await userEvent.click(stars()[2]!);
      await userEvent.keyboard("{ArrowRight}");
      expect(new FormData(form).get("score")).toBe("4");
      expect(form.checkValidity()).toBe(true);
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      mount({ size: "sm" });
      const { width, height } = stars()[0]!.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });

    test.runIf(server.browser === "chromium")(
      "tells filled stars from empty ones in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          mount();
          stars()[1]!.click();
          await expect.poll(() => color(stars()[1]!)).not.toBe(color(stars()[2]!));
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(scripted)("Rating score", () => {
    test("reports numbers and clears when the same star is pressed again", async () => {
      const onValueChange = vi.fn();
      mount({ defaultValue: 2, onValueChange });
      expect(picked()).toBe("2");
      await userEvent.click(stars()[3]!);
      await userEvent.click(stars()[3]!);
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([4, null]);
      expect(picked()).toBe(undefined);
      await userEvent.keyboard(" ");
      expect(picked()).toBe("4");
    });

    test("clears a given score with Space, and picks it again", async () => {
      const onValueChange = vi.fn();
      mount({ defaultValue: 4, onValueChange });
      await userEvent.tab();
      expect(document.activeElement).toBe(stars()[3]);
      await userEvent.keyboard(" ");
      expect(picked()).toBe(undefined);
      await userEvent.keyboard(" ");
      expect(picked()).toBe("4");
      await userEvent.keyboard("{ArrowLeft}");
      expect(picked()).toBe("3");
      await userEvent.keyboard(" ");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([null, 4, 3, null]);
    });

    test("sets the score once with a double click", async () => {
      mount({});
      await userEvent.dblClick(stars()[2]!);
      expect(picked()).toBe("3");
    });

    test("keeps the score when it is required", async () => {
      const onValueChange = vi.fn();
      mount({ required: true, defaultValue: 2, onValueChange });
      await userEvent.click(stars()[1]!);
      await userEvent.keyboard(" ");
      expect(picked()).toBe("2");
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("stays as given while controlled, also when cleared", async () => {
      mount({ value: 2 });
      await userEvent.click(stars()[3]!);
      expect(picked()).toBe("2");
      await userEvent.click(stars()[1]!);
      expect(picked()).toBe("2");
    });

    test("goes back to its first score when the form is reset", async () => {
      const form = document.body.appendChild(document.createElement("form"));
      mount({ defaultValue: 2 }, form);
      await userEvent.click(stars()[1]!);
      expect(picked()).toBe(undefined);
      form.reset();
      await expect.poll(picked).toBe("2");
    });

    test("shows an average as one named image", () => {
      const root = mount({ readOnly: true, value: 4.2 });
      const image = root.querySelector<HTMLElement>('[role="img"]')!;
      expect(image.getAttribute("aria-label")).toBe("4.2 out of 5 stars");
      expect(root.querySelector("input")).toBe(null);
      const width = Number.parseFloat(getComputedStyle(image, "::before").inlineSize);
      expect(width / image.getBoundingClientRect().width).toBeCloseTo(4.2 / 5);
    });
  });
}
