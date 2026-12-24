import "@culmen/css/button.css";
import "@culmen/css/suggestions.css";
import { describeSuggestions, suggestionsFixture } from "@culmen/conformance/suggestions";
import { expect, test } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Suggestions } from "./suggestions.tsx";

describeSuggestions(({ class: className, ...props }, container) =>
  mount(
    <Suggestions items={suggestionsFixture} onSelect={() => {}} {...props} className={className} />,
    container,
  ),
);

test("replaces suggestions that repeat", () => {
  const { set, dispose } = mountWith(
    ["A", "A", "C"],
    (items) => <Suggestions aria-label="Prompts" items={items} onSelect={() => {}} />,
    document.body,
  );
  set(["B"]);
  expect([...document.querySelectorAll("button")].map((item) => item.textContent)).toEqual(["B"]);
  dispose();
});
