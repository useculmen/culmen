import "@culmen/tokens/theme.css";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";

const files = () =>
  performance
    .getEntriesByType("resource")
    .map(({ name }) => /([\w-]+)\.woff2/.exec(name)?.[1])
    .filter(Boolean);

const settle = async () => {
  document.body.getBoundingClientRect();
  await new Promise(requestAnimationFrame);
  await document.fonts.ready;
};

afterEach(() => {
  document.body.removeAttribute("class");
  document.body.removeAttribute("style");
  document.body.replaceChildren();
});

test("downloads Mona Sans by default, and nothing when the tokens name another typeface", async () => {
  const { body } = document;
  body.classList.add("culmen");
  body.style.setProperty("--culmen-font-family-text", "serif");
  body.style.setProperty("--culmen-font-family-heading", "serif");
  body.innerHTML = `
    <h1 style="font-family: var(--culmen-font-family-heading)">Invoices</h1>
    <p style="font-family: var(--culmen-font-family-text)">Three are overdue.</p>`;
  await settle();
  expect(files()).toEqual([]);

  body.removeAttribute("style");
  await expect.poll(files, { timeout: 5000 }).toEqual(["mona-sans"]);
  await settle();
  expect(files()).toEqual(["mona-sans"]);
});

const centerOfZero = async (family: string) => {
  const zero = document.createElement("span");
  zero.textContent = "0";
  zero.style.cssText = `display: inline-block; font: 100px/1 ${family}; font-variant-numeric: tabular-nums; color: black; background: white`;
  document.body.append(zero);
  await settle();
  const image = new Image();
  image.src = `data:image/png;base64,${await page.elementLocator(zero).screenshot({ base64: true, save: false })}`;
  await image.decode();
  const canvas = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
  canvas.drawImage(image, 0, 0);
  return canvas.getImageData(image.width / 2, image.height / 2, 1, 1).data[0];
};

test("draws a tabular zero without a slash", async () => {
  document.body.classList.add("culmen");
  expect(await centerOfZero("var(--culmen-font-family-text)")).toBe(255);
  expect(await centerOfZero("'Mona Sans'")).toBeLessThan(255);
});
