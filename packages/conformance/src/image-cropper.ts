import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/image-cropper";
import type { SpecProps } from "@culmen/core";
import { cropperPicture } from "./image-cropper-fixture.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

interface Crop {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

export interface ImageCropperContract extends SpecProps<typeof spec> {
  class?: string;
  label: string;
  src: string;
  alt: string;
  aspectRatio?: number;
  defaultCrop?: { x: number; y: number; width: number; height: number };
  onCropCommit?: (crop: Crop) => void;
}

export type Render = (props: ImageCropperContract, container: HTMLElement) => () => void;

const find = (part: string) =>
  document.querySelector<HTMLElement>(`.culmen-image-cropper__${part}`)!;

export function describeImageCropper(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (props: Partial<ImageCropperContract> = {}) => {
    const host = document.body.appendChild(document.createElement("main"));
    host.style.cssText = "inline-size: 300px; background: var(--culmen-color-bg-canvas)";
    disposers.push(
      render({ label: "Photo", src: cropperPicture, alt: "Mountains", ...props }, host),
    );
    const root = host.querySelector<HTMLElement>(".culmen-image-cropper")!;
    if (scripted) await expect.poll(() => root.hasAttribute("data-loading")).toBe(false);
    return root;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe("ImageCropper", () => {
    test("names its shape as the spec does", async () => {
      expect((await mount()).dataset.shape).toBe("box");
    });

    test("is a named group with its spec's class, attributes and variables", async () => {
      const root = await mount({ shape: "circle", disabled: true, class: "app-photo" });
      expect(root.getAttribute("role")).toBe(spec.a11y.role);
      expect(root.getAttribute("aria-label")).toBe("Photo");
      expect(root.classList).toContain("app-photo");
      expect(root.getAttribute("data-shape")).toBe("circle");
      expect(root.hasAttribute("data-disabled")).toBe(true);
      const style = getComputedStyle(root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe.runIf(scripted)("ImageCropper use", () => {
    test.each([
      ["light", "box"],
      ["dark", "circle"],
    ] as const)("passes axe in %s as a %s", async (mode, shape) => {
      document.body.dataset.mode = mode;
      await mount({ shape });
      await expectNoAxeViolations();
    });

    test("moves and resizes by keyboard, in the picture's own pixels", async () => {
      const onCropCommit = vi.fn();
      await mount({ defaultCrop: { x: 100, y: 100, width: 200, height: 200 }, onCropCommit });
      find("selection").focus();
      await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
      const moved = onCropCommit.mock.lastCall![0];
      expect(moved.x).toBeGreaterThan(100);
      expect(moved).toMatchObject({ y: 100, width: 200, height: 200 });
      document.querySelector<HTMLElement>('[aria-label="Right edge"]')!.focus();
      await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
      expect(onCropCommit.mock.lastCall![0].width).toBeLessThan(200);
    });

    test("rotates and flips from named buttons with room to press", async () => {
      const onCropCommit = vi.fn();
      await mount({ onCropCommit });
      const buttons = [...document.querySelectorAll("button")];
      expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual([
        "Rotate",
        "Flip",
      ]);
      for (const button of buttons) {
        const { width, height } = button.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
      await userEvent.click(buttons[0]!);
      expect(onCropCommit.mock.lastCall![0].rotation).toBe(90);
    });

    test("fixes a round frame and shows no handles", async () => {
      await mount({ shape: "circle" });
      const { width, height } = find("selection").getBoundingClientRect();
      expect(width).toBeCloseTo(height, 0);
      expect(find("handle")).toBe(null);
    });

    test("says when the picture does not load", async () => {
      const host = document.body.appendChild(document.createElement("main"));
      disposers.push(render({ label: "Photo", src: "data:image/png,x", alt: "Broken" }, host));
      await expect
        .poll(() => host.querySelector(".culmen-image-cropper__error")?.textContent)
        .toBe("The image did not load");
    });
  });
}
