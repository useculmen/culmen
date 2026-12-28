import "@culmen/css/org-chart.css";
import { describeOrgChart, orgFixture } from "@culmen/conformance/org-chart";
import type { OrgPerson } from "@culmen/core";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { OrgChart } from "./org-chart.tsx";

describeOrgChart((props, container) => {
  const dispose = render(
    () => <OrgChart people={orgFixture} defaultValue="ben" {...props} />,
    container,
  );
  flush();
  return dispose;
});

const person = (id: string) => document.querySelector<HTMLElement>(`[data-person="${id}"]`);

let dispose = () => {};

describe("OrgChart while the app changes it", () => {
  afterEach(() => dispose());

  test("shows a person whom the app selects, without moving the focus", () => {
    const [value, setValue] = createSignal<string | null>(null);
    const onExpandedChange = vi.fn();
    dispose = render(
      () => <OrgChart people={orgFixture} value={value()} onExpandedChange={onExpandedChange} />,
      document.body,
    );
    flush();
    expect(person("jun")).toBeNull();
    setValue("jun");
    flush();
    expect(person("jun")!.getAttribute("aria-selected")).toBe("true");
    expect(onExpandedChange.mock.calls[0]![0]).toEqual(["ada", "ben", "fay"]);
    expect(onExpandedChange.mock.calls[0]![1]).toMatchObject({ source: "programmatic" });
    expect(document.activeElement).toBe(document.body);
  });

  test("keeps open reports and the focus when someone gets another manager", () => {
    const [people, setPeople] = createSignal<readonly OrgPerson[]>(orgFixture);
    dispose = render(
      () => <OrgChart people={people()} defaultExpanded={["ada", "ben", "cal"]} />,
      document.body,
    );
    flush();
    const card = person("cal")!;
    card.focus();
    setPeople(orgFixture.map((one) => (one.id === "eli" ? { ...one, managerId: "cal" } : one)));
    flush();
    expect(person("cal")).toBe(card);
    expect(document.activeElement).toBe(card);
    expect(card.contains(person("eli"))).toBe(true);
    expect(person("ben")!.getAttribute("aria-expanded")).toBe("true");
  });

  test("opens the top and shows the selected person when the people arrive later", () => {
    const [people, setPeople] = createSignal<readonly OrgPerson[]>([]);
    dispose = render(() => <OrgChart people={people()} defaultValue="gus" />, document.body);
    flush();
    setPeople(orgFixture);
    flush();
    expect(person("cal")).not.toBeNull();
    expect(person("gus")!.getAttribute("aria-selected")).toBe("true");
  });

  test("shows the person whom the app selected before the people arrived", () => {
    const [people, setPeople] = createSignal<readonly OrgPerson[]>([]);
    const [value, setValue] = createSignal("ada");
    dispose = render(() => <OrgChart people={people()} value={value()} />, document.body);
    flush();
    setValue("gus");
    flush();
    setPeople(orgFixture);
    flush();
    expect(person("gus")!.getAttribute("aria-selected")).toBe("true");
  });

  test("follows controlled state and changes nothing on its own", () => {
    const onExpandedChange = vi.fn();
    dispose = render(
      () => (
        <OrgChart
          people={orgFixture}
          value="ben"
          expanded={["ada"]}
          onExpandedChange={onExpandedChange}
        />
      ),
      document.body,
    );
    flush();
    person("ben")!.querySelector<HTMLElement>(".culmen-org-chart__toggle")!.click();
    flush();
    expect(onExpandedChange.mock.calls[0]![0]).toEqual(["ada", "ben"]);
    expect(person("eli")).toBeNull();
    person("cal")!.click();
    flush();
    expect(person("ben")!.getAttribute("aria-selected")).toBe("true");
  });
});
