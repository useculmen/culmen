import "./field.css";
import "./visually-hidden.css";
import { describeField } from "@culmen/conformance/field";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/field";
import { expect, test } from "vitest";

describeField(renderMarkup(spec));

const field = (label: string, attributes = "") => {
  document.body.insertAdjacentHTML(
    "beforeend",
    `<div class="culmen-field" ${attributes}><label class="culmen-field__label" for="name">${label}</label><input id="name"></div>`,
  );
  const root = document.body.lastElementChild!;
  const inset = () =>
    root.querySelector("input")!.getBoundingClientRect().top - root.getBoundingClientRect().top;
  return { root, inset };
};

test("a hidden label leaves no gap above the control, and a shown one keeps its style", () => {
  const hidden = '<span class="culmen-visually-hidden">Search</span>';
  expect(field(hidden).inset()).toBe(0);
  expect(field(`Name ${hidden}`).inset()).toBeGreaterThan(16);
  expect(field(hidden, "data-required").inset()).toBeGreaterThan(16);
  document.body.replaceChildren();
});
