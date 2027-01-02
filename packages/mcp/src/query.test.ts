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

const checkIcon = (icon?: string) =>
  messages({ component: "IconButton", props: { "aria-label": "Allow", icon } });

const checkItem = (action: object) =>
  checkPlan(catalog, {
    component: "ActionGroup",
    props: { "aria-label": "Order", actions: [action] },
  });

const inside = (inner: string, outer: string) => [
  `${inner} does not go inside ${outer}, which is a control itself. Put them side by side, or keep one of them.`,
];

const holding = (outer: PlanNode, ...children: PlanNode[]) => messages({ ...outer, children });

const inBadge = (component: string, props = {}) =>
  checkPlan(catalog, { component: "Badge", children: [{ component, props }] });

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
              { component: "Dialog.Title", props: { children: "Edit profile" } },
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

  test("takes every icon by its name or import, and names the closest for another", () => {
    for (const icon of ["approval", "approvalIcon", "file-type-pdf", 'fileTypeIcon("a.ts")']) {
      expect(checkIcon(icon)).toEqual([]);
    }
    expect(checkIcon("trash-can")).toEqual([
      expect.stringMatching(
        /^icon takes an icon from @culmen\/icons or its name, not "trash-can"\. Closest: delete/,
      ),
    ]);
    expect(checkIcon()).toEqual([expect.stringMatching(/^icon is required: /)]);
  });

  test("does not refuse what only code can pass, such as the icon of an item", () => {
    expect(checkItem({ value: "new", label: "New", icon: "add" })).toEqual([
      {
        path: "ActionGroup",
        severity: "note",
        message:
          "The docs do not list actions[0].icon. Keep it only when the type of actions has it.",
      },
    ]);
    expect(checkItem({ value: "new" })).toEqual([
      expect.objectContaining({
        severity: "error",
        message: expect.stringMatching(/^actions\[0\]\.label is required/),
      }),
    ]);
    expect(checkItem({ value: "new", label: "New", icon: "nope" })).toEqual([
      expect.objectContaining({
        severity: "error",
        message: expect.stringMatching(/^actions\[0\]\.icon takes an icon/),
      }),
    ]);
    const preview = { href: "/", title: "Home", image: "data:image/png;base64,AA==" };
    expect(messages({ component: "LinkPreview", props: preview })).toEqual([]);
    const items = [{ type: "group", label: "Go to", items: [] }, { type: "separator" }];
    expect(checkPlan(catalog, { component: "CommandPalette", props: { items } })).toEqual(
      [0, 1].map((index) => ({
        path: "CommandPalette",
        severity: "note",
        message: `The docs do not list items[${index}].type. Keep it only when the type of items has it.`,
      })),
    );
    const code = { label: "Code", groups: [4, 6, 5] };
    expect(messages({ component: "TextField", props: code })).toEqual([]);
    expect(messages({ component: "TextField", props: { ...code, groups: "4" } })).toHaveLength(1);
    expect(messages({ component: "IconButton", props: { icon: "add", tooltip: false } })).toEqual([
      expect.stringMatching(/^aria-label is required/),
    ]);
  });

  test.each([
    ["Link", "href", { children: "Home" }],
    ["ButtonLink", "href", { children: "Home" }],
    ["LinkPreview", "href", { title: "Home" }],
    ["Stat", "href", { label: "Orders", value: "12" }],
    ["NotificationCenter", "settingsHref", {}],
    ["SignIn", "forgotHref", {}],
    ["SignIn", "action", {}],
  ])("refuses an unsafe address in %s %s", (component, prop, props) => {
    const unsafe = { ...props, [prop]: "javascript:alert(1)" };
    expect(messages({ component, props: unsafe })).toContainEqual(
      expect.stringContaining(`${prop} takes a web, mail or phone address`),
    );
    expect(messages({ component, props: { ...props, [prop]: "/home" } })).not.toContainEqual(
      expect.stringContaining(`${prop} takes`),
    );
  });

  test("checks the values of a row where the component takes only plain ones", () => {
    const rows = [{ id: "a", parts: [{ id: "b" }] }];
    const columns = [{ key: "id", header: "Id" }];
    expect(messages({ component: "Table", props: { caption: "Parts", columns, rows } })).toEqual([
      expect.stringMatching(/^rows\[0\]\.parts takes text, a number/),
    ]);
    const table = { caption: "Parts", columns: [], data: rows };
    expect(messages({ component: "DataTable", props: table })).toEqual([]);
  });

  test("refuses a card in a card and allows a dialog in a dialog", () => {
    expect(messages(nested("Card", "Card"))).toEqual(["Card does not go inside Card."]);
    expect(messages(nested("Card.Root", "Card.Root"))).toEqual(["Card does not go inside Card."]);
    expect(messages(nested("Card.Root", "Card.Content"))).toEqual([]);
    expect(messages(nested("Dialog.Root", "Dialog.Root"))).toEqual([]);
  });

  test.each(["Dialog", "AlertDialog", "Drawer", "Popover"])("asks for the name of a %s", (name) => {
    const plan = (props: Record<string, unknown>, ...children: PlanNode[]): PlanNode => ({
      component: `${name}.Root`,
      children: [
        { component: `${name}.Trigger`, props: { children: "Open" } },
        { component: `${name}.Content`, props, children },
      ],
    });
    const title = { component: `${name}.Title`, props: { children: "Edit" } };
    const unnamed = [
      `${name}.Content has no name. Add ${name}.Title, or an aria-label when no title shows.`,
    ];
    for (const framework of frameworks) {
      expect(messages(plan({}), framework)).toEqual(unnamed);
      expect(messages(plan({}, plan({}, title)), framework)).toEqual(unnamed);
      expect(messages(plan({}, title), framework)).toEqual([]);
      expect(messages(plan({}, { component: "Stack", children: [title] }), framework)).toEqual([]);
      expect(messages(plan({ "aria-label": "Edit" }), framework)).toEqual([]);
      expect(messages(plan({ "aria-labelledby": "edit" }), framework)).toEqual([]);
    }
    expect(messages({ component: name, children: [{ component: "Icon" }] })).toEqual([]);
  });

  test("refuses a control in a button or a link", () => {
    const label = { children: "Save" };
    const button = { component: "Button", props: label };
    const link = { component: "Link", props: { ...label, href: "/" } };
    expect(holding(button, button)).toEqual(inside("Button", "Button"));
    expect(holding(link, button)).toEqual(inside("Button", "Link"));
    expect(holding(button, link)).toEqual(inside("Link", "Button"));
    expect(holding(link, { component: "Icon" }, { component: "Text", children: [button] })).toEqual(
      inside("Button", "Link"),
    );
    expect(holding(link, { component: "Checkbox", props: label })).toEqual(
      inside("Checkbox", "Link"),
    );
    const tooltip = (trigger: PlanNode) => holding({ component: "Tooltip.Root" }, trigger);
    expect(tooltip({ component: "Tooltip.Trigger", children: [button] })).toEqual(
      inside("Button", "Tooltip.Trigger"),
    );
    const menu = {
      component: "Menu.Root",
      children: [{ component: "Menu.Trigger", props: label }],
    };
    expect(holding(button, menu)).toEqual(inside("Menu.Trigger", "Button"));
  });

  test("allows a control beside a trigger, in a holder and where render replaces the button", () => {
    const button = { component: "Button", props: { children: "Save" } };
    const holders: PlanNode[] = [
      { component: "Card.Root", children: [button] },
      { component: "Toolbar.Root", props: { "aria-label": "Edit" }, children: [button] },
      {
        component: "Checkbox",
        children: [{ component: "Link", props: { href: "/", children: "Terms" } }],
      },
      { component: "Toggle", props: { render: "link" }, children: [button] },
      {
        component: "Breadcrumb.Root",
        children: [
          {
            component: "Breadcrumb.Item",
            children: [{ component: "Menu.Root", children: [{ component: "Menu.Trigger" }] }],
          },
        ],
      },
    ];
    for (const holder of holders) expect(messages(holder)).toEqual([]);
  });

  test("notes a block in a component that holds text", () => {
    expect(inBadge("Card")).toEqual([
      {
        path: "Badge > Card[0]",
        severity: "note",
        message: "Badge holds text, and Card is a block. Put Card beside it.",
      },
    ]);
    expect(inBadge("Icon")).toEqual([]);
    expect(inBadge("Text", { children: "New" })).toEqual([]);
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
