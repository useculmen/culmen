import { describe, expect, test } from "vitest";
import { frameworks, loadCatalog, type Framework } from "./catalog.ts";
import { checkPlan, search, type PlanNode } from "./query.ts";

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
    ["notifications", "NotificationCenter"],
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

const messages = (node: PlanNode, framework?: Framework) =>
  checkPlan(catalog, node, undefined, framework).map(({ message }) => message);

const nested = (outer: string, inner: string): PlanNode => ({
  component: outer,
  children: [{ component: "Stack", children: [{ component: inner }] }],
});

const checkValue = (component: string, props: Record<string, unknown>) =>
  messages({ component, props: { children: "Agree", ...props } });

describe("checkPlan", () => {
  test("accepts a plan that matches the specs", () => {
    expect(
      checkPlan(catalog, {
        component: "Dialog.Root",
        props: { defaultOpen: true },
        children: [
          { component: "Dialog.Trigger", props: { variant: "outline", children: "Edit" } },
          {
            component: "Dialog.Content",
            props: { size: "sm" },
            children: [
              {
                component: "Button",
                props: { children: "Save", variant: "outline", loading: true, onClick: "save" },
              },
            ],
          },
        ],
      }),
    ).toEqual([]);
  });

  test("names the part a prop belongs on when a plan names only the component", () => {
    expect(checkPlan(catalog, { component: "Dialog", props: { open: true, size: "sm" } })).toEqual([
      { path: "Dialog", severity: "note", message: "size belongs on Dialog.Content." },
    ]);
    expect(messages({ component: "Dialog.Root", props: { size: "sm" } })).toEqual([
      "Dialog.Root has no size. size belongs on Dialog.Content.",
    ]);
  });

  test("asks for a part's root, unless a controller connects the part", () => {
    expect(messages({ component: "Dialog.Trigger" })).toEqual([
      "Dialog.Trigger goes inside Dialog.Root.",
    ]);
    expect(messages({ component: "Dialog.Trigger", props: { controller: "editing" } })).toEqual([]);
    expect(
      messages({
        component: "Sidebar.Provider",
        children: [{ component: "Sidebar.Root" }, { component: "Sidebar.Inset" }],
      }),
    ).toEqual([]);
    expect(messages({ component: "Dialog.Footer" })[0]).toMatch(
      /^Dialog has no Footer part\. Its parts: Dialog\.Root, /,
    );
  });

  test("names the closest prop for one that does not exist", () => {
    const table = { caption: "Orders", data: [], columns: [] };
    const check = (props: Record<string, unknown>) =>
      messages({ component: "DataTable", props: { ...table, ...props } });
    expect(check({ column: [] })).toEqual(["DataTable has no column prop. Closest: columns."]);
    expect(check({ onPageChanged: "load" })).toEqual([
      expect.stringMatching(/^DataTable has no onPageChanged prop\. Closest: onPageChange/),
    ]);
    expect(messages({ component: "Stack", props: { children: "Hi", className: "wide" } })).toEqual([
      "Stack has no className prop. Closest: class.",
    ]);
    expect(
      messages({ component: "Stack", props: { children: "Hi", className: "wide" } }, "react"),
    ).toEqual([]);
  });

  test("checks a value against the prop's type", () => {
    expect(checkValue("Checkbox", { checked: "false" })).toEqual(["checked takes true or false."]);
    expect(checkValue("Checkbox", { defaultChecked: true })).toEqual([]);
    expect(checkValue("Tabs.Root", { value: 1 })).toEqual(["value takes string | null, not 1."]);
    expect(checkValue("Tabs.Root", { value: null })).toEqual([]);
  });

  test("lets attributes and events of the element through", () => {
    const props = {
      id: "save",
      title: "Saves the draft",
      "aria-describedby": "hint",
      "data-testid": "save",
      onFocus: "track",
      children: "Save",
    };
    for (const framework of frameworks) {
      expect(messages({ component: "Button", props }, framework)).toEqual([]);
    }
    expect(messages({ component: "Dialog.Root", props: { "data-testid": "edit" } })).toEqual([
      expect.stringContaining("Dialog.Root has no data-testid prop."),
    ]);
  });

  test("refuses a card in a card and allows a dialog in a dialog", () => {
    expect(messages(nested("Card", "Card"))).toEqual(["Card does not go inside Card."]);
    expect(messages(nested("Card.Root", "Card.Root"))).toEqual(["Card does not go inside Card."]);
    expect(messages(nested("Card.Root", "Card.Content"))).toEqual([]);
    expect(messages(nested("Dialog.Root", "Dialog.Root"))).toEqual([]);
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

  test("lists the props when none is close to one that does not exist", () => {
    expect(
      checkPlan(catalog, { component: "Button", props: { children: "Save", tone: "info" } }),
    ).toEqual([
      expect.objectContaining({
        severity: "error",
        message: expect.stringMatching(/^Button has no tone prop\. Its props: .*variant/),
      }),
    ]);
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
