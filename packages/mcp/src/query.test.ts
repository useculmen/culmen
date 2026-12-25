import { describe, expect, test } from "vitest";
import { loadCatalog } from "./catalog.ts";
import { checkPlan, search } from "./query.ts";

const catalog = await loadCatalog();

describe("search", () => {
  test("ranks an exact name first", () => {
    expect(search(catalog, "dialog")[0]?.name).toBe("Dialog");
    expect(search(catalog, "alert dialog")[0]?.name).toBe("AlertDialog");
  });

  test("finds a component by what it is for", () => {
    expect(search(catalog, "date input")[0]?.name).toBe("DatePicker");
  });

  test.each([
    ["modal", "Dialog"],
    ["dropdown", "Menu"],
    ["snackbar", "Toast"],
    ["notifications", "Toast"],
    ["confirm delete", "AlertDialog"],
    ["divider", "Separator"],
    ["wizard", "Stepper"],
    ["kanban", "Board"],
    ["textarea", "TextArea"],
    ["breadcrumbs", "Breadcrumb"],
    ["human in the loop", "ApprovalRequest"],
    ["thinking", "Reasoning"],
  ])("finds %s, a name people use for a component", (query, name) => {
    expect(search(catalog, query)[0]?.name).toBe(name);
  });

  test("finds a component by a finer point of its behavior", () => {
    expect(search(catalog, "ghost")[0]?.name).toBe("PromptEditor");
  });
});

describe("checkPlan", () => {
  test("accepts a plan that matches the specs", () => {
    expect(
      checkPlan(catalog, {
        component: "Dialog",
        props: { size: "sm" },
        children: [
          {
            component: "Button",
            props: { children: "Save", variant: "outline", loading: true, onClick: "save" },
          },
        ],
      }),
    ).toEqual([]);
  });

  test("flags values outside the spec and suggests a component for a typo", () => {
    const findings = checkPlan(catalog, {
      component: "Dialog",
      props: { size: "xl" },
      children: [
        { component: "Buton", props: { loading: "yes" } },
        { component: "Button", props: { children: "Save", loading: "yes" } },
      ],
    });
    expect(findings.map((finding) => [finding.path, finding.severity])).toEqual([
      ["Dialog", "error"],
      ["Dialog > Buton[0]", "error"],
      ["Dialog > Button[1]", "error"],
    ]);
    expect(findings[1]?.message).toContain("Closest: Button");
  });

  test("asks for the data a component cannot do without", () => {
    const check = (component: string, props: Record<string, unknown>) =>
      checkPlan(catalog, { component, props }).map(({ message }) => message);
    expect(check("Select", { items: ["Viewer"] })).toEqual([
      "label is required: content. The visible name of the field.",
    ]);
    expect(check("Select", { label: "Role", items: [{ value: "viewer" }] })).toEqual([
      "items[0].label is required: a string. The visible text of the choice.",
    ]);
    expect(
      check("Select", {
        label: "Role",
        defaultValue: "a",
        items: ["a", { value: "b", label: "B" }],
      }),
    ).toEqual([]);
    expect(
      checkPlan(catalog, {
        component: "Checkbox",
        children: [{ component: "Link", props: { href: "/terms", children: "Terms" } }],
      }),
    ).toEqual([]);
  });

  test("notes a prop the spec does not list", () => {
    expect(
      checkPlan(catalog, { component: "Button", props: { children: "Save", tone: "info" } }),
    ).toEqual([expect.objectContaining({ severity: "note" })]);
  });

  test("names a component that React does not have yet", () => {
    const solidOnly = catalog.map((entry) =>
      entry.id === "card" ? { ...entry, examples: { solid: entry.examples.solid } } : entry,
    );
    const plan = { component: "Stack", children: [{ component: "Card" }] };
    expect(checkPlan(solidOnly, plan)).toEqual([]);
    expect(checkPlan(solidOnly, plan, undefined, "react")).toEqual([
      {
        path: "Stack > Card[0]",
        severity: "error",
        message: "Card has no React version yet. Only Solid has it.",
      },
    ]);
  });
});
