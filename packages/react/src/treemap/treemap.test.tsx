import "@culmen/css/treemap.css";
import { settle } from "@culmen/conformance/overlay";
import { describeTreemap, treemapFixture } from "@culmen/conformance/treemap";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { LocaleProvider } from "../locale/index.ts";
import { componentsDrawn } from "../story-support/drawn.ts";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Treemap } from "./index.ts";

const { label, ...fixture } = treemapFixture;

describeTreemap(({ class: className, locale = "en-US", ...props }, container) =>
  mount(
    <LocaleProvider locale={locale}>
      <Treemap {...fixture} {...props} aria-label={label} className={className} />
    </LocaleProvider>,
    container,
  ),
);

test("draws only the cells again when another one is active, and nothing for equal data", async () => {
  const { dispose, set } = mountWith(
    fixture.data as readonly (typeof fixture.data)[number][],
    (data) => <Treemap {...fixture} data={data} aria-label={label} onCellPress={() => {}} />,
    document.body.appendChild(document.createElement("div")),
  );
  onTestFinished(dispose);
  await settle();
  document.querySelector<HTMLElement>(".culmen-chart__plot")!.focus();
  const drawn = await componentsDrawn(() => userEvent.keyboard("{ArrowRight}"));
  expect(drawn).toEqual(["Plot", "Cells"]);
  const again = await componentsDrawn(() => set(fixture.data.map((row) => ({ ...row }))));
  expect(again).not.toContain("Cells");
  expect(again).not.toContain("DataTable");
});

test("gives the figure to a ref", () => {
  let given: HTMLElement | null = null;
  const attach = (element: HTMLElement | null) => {
    if (element) given = element;
  };
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = mount(<Treemap {...fixture} aria-label={label} ref={attach} />, host);
  expect(given).toBe(host.querySelector("figure"));
  dispose();
  host.remove();
});
