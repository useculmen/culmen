import "@culmen/css/org-chart.css";
import { describeOrgChart, orgFixture } from "@culmen/conformance/org-chart";
import type { OrgPerson } from "@culmen/core";
import { flushSync } from "react-dom";
import { afterEach, describe, expect, test, vi } from "vitest";
import { mount as mountView, mountWith } from "../story-support/mount.tsx";
import { OrgChart } from "./org-chart.tsx";

describeOrgChart(({ class: className, ...props }, container) =>
  mountView(
    <OrgChart people={orgFixture} defaultValue="ben" {...props} className={className} />,
    container,
  ),
);

const person = (id: string) => document.querySelector<HTMLElement>(`[data-person="${id}"]`);

let dispose = () => {};

describe("OrgChart while the app changes it", () => {
  afterEach(() => dispose());

  test("shows a person whom the app selects, without moving the focus", async () => {
    const onExpandedChange = vi.fn();
    const changing = mountWith<string | null>(
      null,
      (value) => <OrgChart people={orgFixture} value={value} onExpandedChange={onExpandedChange} />,
      document.body,
    );
    dispose = changing.dispose;
    expect(person("jun")).toBeNull();
    changing.set("jun");
    await expect.poll(() => person("jun")?.getAttribute("aria-selected")).toBe("true");
    expect(onExpandedChange.mock.calls[0]![0]).toEqual(["ada", "ben", "fay"]);
    expect(onExpandedChange.mock.calls[0]![1]).toMatchObject({ source: "programmatic" });
    expect(document.activeElement).toBe(document.body);
  });

  test("keeps open reports and the focus when someone gets another manager", () => {
    const changing = mountWith<readonly OrgPerson[]>(
      orgFixture,
      (people) => <OrgChart people={people} defaultExpanded={["ada", "ben", "cal"]} />,
      document.body,
    );
    dispose = changing.dispose;
    const card = person("cal")!;
    card.focus();
    changing.set(orgFixture.map((one) => (one.id === "eli" ? { ...one, managerId: "cal" } : one)));
    expect(person("cal")).toBe(card);
    expect(document.activeElement).toBe(card);
    expect(card.contains(person("eli"))).toBe(true);
    expect(person("ben")!.getAttribute("aria-expanded")).toBe("true");
  });

  test("opens the top and shows the selected person when the people arrive later", () => {
    const changing = mountWith<readonly OrgPerson[]>(
      [],
      (people) => <OrgChart people={people} defaultValue="gus" />,
      document.body,
    );
    dispose = changing.dispose;
    changing.set(orgFixture);
    expect(person("cal")).not.toBeNull();
    expect(person("gus")!.getAttribute("aria-selected")).toBe("true");
  });

  test("shows the person whom the app selected before the people arrived", () => {
    const changing = mountWith<{ people: readonly OrgPerson[]; value: string }>(
      { people: [], value: "ada" },
      (given) => <OrgChart {...given} />,
      document.body,
    );
    dispose = changing.dispose;
    changing.set({ people: [], value: "gus" });
    changing.set({ people: orgFixture, value: "gus" });
    expect(person("gus")!.getAttribute("aria-selected")).toBe("true");
  });

  test("follows controlled state and changes nothing on its own", () => {
    const onExpandedChange = vi.fn();
    dispose = mountView(
      <OrgChart
        people={orgFixture}
        value="ben"
        expanded={["ada"]}
        onExpandedChange={onExpandedChange}
      />,
      document.body,
    );
    flushSync(() =>
      person("ben")!.querySelector<HTMLElement>(".culmen-org-chart__toggle")!.click(),
    );
    expect(onExpandedChange.mock.calls[0]![0]).toEqual(["ada", "ben"]);
    expect(person("eli")).toBeNull();
    flushSync(() => person("cal")!.click());
    expect(person("ben")!.getAttribute("aria-selected")).toBe("true");
  });
});
