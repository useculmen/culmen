import "@culmen/css/treemap.css";
import { describeTreemap, treemapFixture } from "@culmen/conformance/treemap";
import { render } from "@solidjs/web";
import { flush, omit } from "solid-js";
import { expect, test } from "vitest";
import { LocaleProvider } from "../locale/locale.tsx";
import { Treemap } from "./treemap.tsx";

const fixture = omit(treemapFixture, "label");

describeTreemap((props, container) => {
  const rest = omit(props, "locale");
  const dispose = render(
    () => (
      <LocaleProvider locale={props.locale ?? "en-US"}>
        <Treemap {...fixture} aria-label={treemapFixture.label} {...rest} />
      </LocaleProvider>
    ),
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
  const dispose = render(() => <Treemap {...fixture} aria-label="Costs" ref={attach} />, host);
  flush();
  expect(given).toBe(host.querySelector("figure"));
  dispose();
  host.remove();
});
