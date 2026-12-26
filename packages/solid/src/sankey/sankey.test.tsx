import "@culmen/css/sankey.css";
import { describeSankey, sankeyFixture } from "@culmen/conformance/sankey";
import { render } from "@solidjs/web";
import { flush, omit } from "solid-js";
import { expect, test } from "vitest";
import { Sankey } from "./sankey.tsx";

const fixture = omit(sankeyFixture, "label");

describeSankey((props, container) => {
  const dispose = render(
    () => <Sankey {...fixture} aria-label={sankeyFixture.label} {...props} />,
    container,
  );
  flush();
  return dispose;
});

test("gives the figure to a ref", () => {
  let given: HTMLElement | null = null;
  const attach = (element: HTMLElement | null) => {
    if (element) given = element;
  };
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <Sankey {...fixture} aria-label="Visits" ref={attach} />, host);
  flush();
  expect(given).toBe(host.querySelector("figure"));
  dispose();
  host.remove();
});
