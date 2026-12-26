import "@culmen/css/sankey.css";
import { settle } from "@culmen/conformance/overlay";
import { describeSankey, sankeyFixture } from "@culmen/conformance/sankey";
import type { ChartRow } from "@culmen/core/chart";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { componentsDrawn } from "../story-support/drawn.ts";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Sankey } from "./index.ts";

const { label, ...fixture } = sankeyFixture;

describeSankey(({ class: className, ...props }, container) =>
  mount(<Sankey {...fixture} {...props} aria-label={label} className={className} />, container),
);

test("draws only the flows again when another one is active, and nothing for equal data", async () => {
  const { dispose, set } = mountWith(
    fixture.data as readonly ChartRow[],
    (data) => <Sankey {...fixture} data={data} aria-label={label} />,
    document.body.appendChild(document.createElement("div")),
  );
  onTestFinished(dispose);
  await settle();
  document.querySelector<HTMLElement>(".culmen-chart__plot")!.focus();
  const drawn = await componentsDrawn(() => userEvent.keyboard("{ArrowRight}"));
  expect(drawn).toEqual(["Plot", "Flows"]);
  const again = await componentsDrawn(() => set(fixture.data.map((row) => ({ ...row }))));
  expect(again).not.toContain("Flows");
  expect(again).not.toContain("Nodes");
  expect(again).not.toContain("DataTable");
});

test("gives the figure to a ref", () => {
  let given: HTMLElement | null = null;
  const attach = (element: HTMLElement | null) => {
    if (element) given = element;
  };
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = mount(<Sankey {...fixture} aria-label={label} ref={attach} />, host);
  expect(given).toBe(host.querySelector("figure"));
  dispose();
  host.remove();
});
