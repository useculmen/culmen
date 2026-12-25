import "@culmen/tokens/theme.css";
import { afterEach, expect, test } from "vitest";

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
