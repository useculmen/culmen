import "@culmen/css/inline-citation.css";
import { describeInlineCitation } from "@culmen/conformance/inline-citation";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { InlineCitation } from "./inline-citation.tsx";

describeInlineCitation(({ href, ...props }, container) => {
  const dispose = render(
    () => <InlineCitation href={href as `#${string}`} {...props} />,
    container,
  );
  flush();
  return dispose;
});

let dispose = () => {};

const card = () => document.querySelector<HTMLElement>(".culmen-hover-card:popover-open");

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

test("previews the source and its passage on keyboard focus, and still goes to the list", async () => {
  const quote = "Enter activates the disclosure control.";
  dispose = render(
    () => (
      <>
        <InlineCitation
          href="#preview-source"
          aria-label="Source 1: Disclosure pattern"
          source={{ title: "Disclosure pattern", url: "https://www.w3.org/WAI/", quote }}
        >
          1
        </InlineCitation>
        <a id="preview-source" href="https://www.w3.org/WAI/">
          Disclosure pattern
        </a>
      </>
    ),
    document.body,
  );
  flush();
  await userEvent.keyboard("{Tab}");
  await expect.poll(() => card()?.textContent, { timeout: 3000 }).toContain(quote);
  expect(card()!.textContent).toContain("w3.org");
  await userEvent.keyboard("{Enter}");
  expect(document.activeElement).toBe(document.getElementById("preview-source"));
});
