import "@culmen/tokens/theme.css";
import "./alert.css";
import "./audio-clip.css";
import "./image-cropper.css";
import "./range-slider.css";
import "./rating.css";
import "./slider.css";
import { afterEach, expect, test } from "vitest";
import { commands } from "vitest/browser";

afterEach(() => commands.emulateMoreContrast(false));

const lightness = (color: string) => Number(/^okl(?:ch|ab)\(([\d.]+)/.exec(color)?.[1]);

const alertBorder = (contrast?: "more" | "standard") => {
  const root = document.createElement("div");
  root.className = "culmen";
  root.dataset.mode = "light";
  if (contrast) root.dataset.contrast = contrast;
  const alert = document.createElement("div");
  alert.className = "culmen-alert";
  const probe = document.createElement("div");
  probe.style.color = "var(--culmen-alert-icon)";
  alert.append(probe);
  root.append(alert);
  document.body.append(root);
  const drawn = lightness(getComputedStyle(alert).borderTopColor);
  const full = lightness(getComputedStyle(probe).color);
  root.remove();
  return drawn - full;
};

test("faint edges turn solid when the root or the device asks for more contrast", async () => {
  expect(alertBorder()).toBeGreaterThan(0.1);
  expect(alertBorder("more")).toBeCloseTo(0, 2);
  await commands.emulateMoreContrast(true);
  expect(alertBorder()).toBeCloseTo(0, 2);
  expect(alertBorder("standard")).toBeGreaterThan(0.1);
});

test("the filled part of a score, a slider and a clip stands out from the empty part", () => {
  const root = document.createElement("div");
  root.className = "culmen";
  root.dataset.contrast = "more";
  document.body.append(root);
  const colorOf = (className: string, property: string) => {
    const part = document.createElement("div");
    part.className = className;
    const probe = document.createElement("div");
    probe.style.color = `var(--culmen-${property})`;
    part.append(probe);
    root.append(part);
    return lightness(getComputedStyle(probe).color);
  };
  for (const mode of ["light", "dark"]) {
    root.dataset.mode = mode;
    for (const [className, filled, empty] of [
      ["culmen-rating__score", "rating-fill", "rating-empty"],
      ["culmen-slider", "slider-fill", "slider-track"],
      ["culmen-image-cropper", "slider-fill", "slider-track"],
      ["culmen-range-slider", "range-slider-fill", "range-slider-track"],
      ["culmen-audio-clip", "audio-clip-played", "audio-clip-rest"],
    ] as const) {
      const outer = className === "culmen-rating__score" ? "culmen-rating" : className;
      const fill = colorOf(outer, filled);
      expect(Math.abs(fill - colorOf(className, empty)), `${className} in ${mode}`).toBeGreaterThan(
        0.3,
      );
    }
  }
  root.remove();
});
