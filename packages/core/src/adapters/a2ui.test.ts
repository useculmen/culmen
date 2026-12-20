import { iconNames } from "@culmen/icons";
import { describe, expect, it, vi } from "vitest";
import {
  a2uiBasicActions,
  a2uiDepthLimit,
  a2uiIcon,
  a2uiIcons,
  a2uiMediaUrl,
  a2uiBasicFunctions,
  applyA2uiMessage,
  createA2uiAction,
  resolveA2uiNode,
  runA2uiLocalAction,
  type A2uiMessage,
  type A2uiSurfaces,
} from "./a2ui.ts";

const run = (messages: A2uiMessage[]) => messages.reduce<A2uiSurfaces>(applyA2uiMessage, {});

const booking: A2uiMessage[] = [
  {
    version: "v0.9",
    createSurface: { surfaceId: "s1", catalogId: "https://a2ui.org/catalogs/basic" },
  },
  {
    version: "v0.9",
    updateComponents: {
      surfaceId: "s1",
      components: [
        { id: "root", component: "Column", children: ["title", "rooms", "name", "book"] },
        { id: "title", component: "Text", text: { path: "/hotel" }, variant: "h2" },
        { id: "rooms", component: "List", children: { componentId: "room", path: "/rooms" } },
        { id: "room", component: "Text", text: { path: "name" } },
        { id: "name", component: "TextField", label: "Guest name", value: { path: "/guest/name" } },
        {
          id: "book",
          component: "Button",
          child: "bookLabel",
          action: { event: { name: "book", context: { guest: { path: "/guest/name" } } } },
        },
        { id: "bookLabel", component: "Text", text: "Book" },
      ],
    },
  },
  {
    version: "v0.9",
    updateDataModel: {
      surfaceId: "s1",
      value: {
        hotel: "Fjord Inn",
        rooms: [{ name: "Single" }, { name: "Double" }],
        guest: { name: "Ada" },
      },
    },
  },
];

describe("A2UI", () => {
  it("resolves bindings, relative paths in templates and single children", () => {
    const surface = run(booking)["s1"]!;
    const root = resolveA2uiNode(surface)!;
    const [title, rooms, name, book] = root.children;
    expect(title?.props).toEqual({ text: "Fjord Inn", variant: "h2" });
    expect(rooms?.children.map((room) => [room.scope, room.props["text"]])).toEqual([
      ["/rooms/0", "Single"],
      ["/rooms/1", "Double"],
    ]);
    expect(name?.bindings).toEqual({ value: "/guest/name" });
    expect(book?.child?.props).toEqual({ text: "Book" });
  });

  it("updates and removes data at a path without touching the rest", () => {
    const surfaces = run([
      ...booking,
      {
        version: "v0.9",
        updateDataModel: { surfaceId: "s1", path: "/guest/name", value: "Grace" },
      },
      { version: "v0.9", updateDataModel: { surfaceId: "s1", path: "/rooms/0" } },
    ]);
    expect(surfaces["s1"]!.data).toEqual({
      hotel: "Fjord Inn",
      rooms: [{ name: "Double" }],
      guest: { name: "Grace" },
    });
  });

  it("builds the action message with its context resolved", () => {
    const surface = run(booking)["s1"]!;
    const book = resolveA2uiNode(surface)!.children[3]!;
    expect(createA2uiAction(surface, book, new Date("2026-12-18T00:00:00Z"))).toEqual({
      version: "v0.9",
      action: {
        name: "book",
        surfaceId: "s1",
        sourceComponentId: "book",
        timestamp: "2026-12-18T00:00:00.000Z",
        context: { guest: "Ada" },
      },
    });
  });

  it("fails closed on unknown functions, missing components and cycles", () => {
    const surface = run([
      { version: "v0.9", createSurface: { surfaceId: "s2", catalogId: "basic" } },
      {
        version: "v0.9",
        updateComponents: {
          surfaceId: "s2",
          components: [
            { id: "root", component: "Column", children: ["loop", "ghost", "formatted"] },
            { id: "loop", component: "Card", child: "root" },
            {
              id: "formatted",
              component: "Text",
              text: { call: "fetchSecrets", args: { value: "x" } },
            },
          ],
        },
      },
    ])["s2"]!;
    const root = resolveA2uiNode(surface)!;
    expect(root.children.map((node) => node.id)).toEqual(["loop", "formatted"]);
    expect(root.children[0]!.child).toBeNull();
    expect(root.children[1]!.props["text"]).toBeUndefined();
  });

  it("resolves the components that tabs and modals refer to by id", () => {
    const surface = run([
      { version: "v0.9", createSurface: { surfaceId: "s3", catalogId: "basic" } },
      {
        version: "v0.9",
        updateComponents: {
          surfaceId: "s3",
          components: [
            { id: "root", component: "Column", children: ["tabs", "modal"] },
            {
              id: "tabs",
              component: "Tabs",
              tabs: [
                { title: "One", child: "one" },
                { title: "Two", child: "missing" },
              ],
            },
            { id: "modal", component: "Modal", trigger: "open", content: "one" },
            { id: "one", component: "Text", text: "First" },
            { id: "open", component: "Text", text: "Open" },
          ],
        },
      },
    ])["s3"]!;
    const [tabs, modal] = resolveA2uiNode(surface)!.children;
    expect(tabs?.props["tabs"]).toEqual([
      { title: "One", child: "one" },
      { title: "Two", child: "missing" },
    ]);
    expect(Object.keys(tabs!.slots)).toEqual(["tabs/0"]);
    expect(modal?.slots["trigger"]?.props).toEqual({ text: "Open" });
    expect(modal?.slots["content"]?.props).toEqual({ text: "First" });
  });

  it("runs the basic catalog functions", () => {
    const { regex, length, numeric, email, and, or, not, pluralize, formatCurrency } =
      a2uiBasicFunctions;
    expect([
      regex!({ value: "AB-12", pattern: "^[A-Z]{2}-\\d+$" }),
      regex!({ value: "abab", pattern: "^(ab)+$" }),
      length!({ value: "Ada", min: 2, max: 3 }),
      length!({ value: [], min: 1 }),
      numeric!({ value: "7", min: 1, max: 8 }),
      numeric!({ value: "many", min: 1 }),
      email!({ value: "ada@example.com" }),
      email!({ value: "ada@" }),
      and!({ values: [true, true] }),
      or!({ values: [false, false] }),
      not!({ value: false }),
    ]).toEqual([true, false, true, false, true, false, true, false, true, false, true]);
    expect(pluralize!({ value: 1, one: "1 guest", other: "guests" })).toBe("1 guest");
    expect(pluralize!({ value: 3, one: "1 guest", other: "guests" })).toBe("guests");
    expect(formatCurrency!({ value: 12, currency: "eur" })).toMatch(/12\.00/);
  });

  it("resolves function calls and reports failed checks", () => {
    const surface = run([
      { version: "v0.9", createSurface: { surfaceId: "s4", catalogId: "basic" } },
      {
        version: "v0.9",
        updateComponents: {
          surfaceId: "s4",
          components: [
            {
              id: "root",
              component: "TextField",
              label: { call: "formatString", args: { value: "Email for ${/guest} \\${x}" } },
              value: { path: "/email" },
              checks: [
                {
                  condition: { call: "required", args: { value: { path: "/email" } } },
                  message: "Enter an email",
                },
                {
                  condition: { call: "email", args: { value: { path: "/email" } } },
                  message: "Enter a valid email",
                },
              ],
            },
          ],
        },
      },
      {
        version: "v0.9",
        updateDataModel: { surfaceId: "s4", value: { guest: "Ada", email: "ada@" } },
      },
    ])["s4"]!;
    const node = resolveA2uiNode(surface)!;
    expect(node.props["label"]).toBe("Email for Ada ${x}");
    expect(node.errors).toEqual(["Enter a valid email"]);
    expect(resolveA2uiNode(surface, {})!.errors).toEqual(["Enter an email", "Enter a valid email"]);
  });

  it("formats dates with a Unicode pattern", () => {
    const { formatDate } = a2uiBasicFunctions;
    const date = "2026-01-16T14:05:09";
    expect(formatDate!({ value: date, format: "yyyy-MM-dd HH:mm:ss" })).toBe("2026-01-16 14:05:09");
    expect(formatDate!({ value: date, format: "h:mm a 'on' d/M/yy" })).toBe("2:05 PM on 16/1/26");
    expect(formatDate!({ value: date, format: "EEEE, d MMMM" })).toMatch(/^Friday, 16 January$/);
    expect(formatDate!({ value: "soon", format: "yyyy" })).toBe("");
  });

  it("runs a local function call action and opens only web, mail and phone links", () => {
    const surface = run([
      { version: "v0.9", createSurface: { surfaceId: "s5", catalogId: "basic" } },
      {
        version: "v0.9",
        updateComponents: {
          surfaceId: "s5",
          components: [
            {
              id: "root",
              component: "Button",
              action: { functionCall: { call: "openUrl", args: { url: { path: "/link" } } } },
            },
          ],
        },
      },
      {
        version: "v0.9",
        updateDataModel: { surfaceId: "s5", value: { link: "https://a2ui.org" } },
      },
    ])["s5"]!;
    const open = vi.fn();
    vi.stubGlobal("window", { open, location: { href: "https://example.com/" } });
    try {
      const node = resolveA2uiNode(surface)!;
      expect(runA2uiLocalAction(surface, node)).toBe(true);
      a2uiBasicActions["openUrl"]!({ url: "javascript:alert(1)" });
      expect(open.mock.calls).toEqual([["https://a2ui.org/", "_blank", "noopener,noreferrer"]]);
      expect(createA2uiAction(surface, node)).toBeNull();
      expect(runA2uiLocalAction(surface, node, a2uiBasicFunctions, {})).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("stops at the depth limit instead of overflowing the stack", () => {
    const components = Array.from({ length: 5000 }, (_, index) => ({
      id: index === 0 ? "root" : `level${index}`,
      component: "Column",
      children: [`level${index + 1}`],
    }));
    const surface = run([
      { version: "v0.9", createSurface: { surfaceId: "deep", catalogId: "basic" } },
      { version: "v0.9", updateComponents: { surfaceId: "deep", components } },
    ])["deep"]!;
    let depth = 0;
    for (let node = resolveA2uiNode(surface); node; node = node.children[0] ?? null) depth += 1;
    expect(depth).toBe(a2uiDepthLimit);
  });

  it("gives a child that has not arrived a pending node only when asked", () => {
    const surface = run([
      { version: "v0.9", createSurface: { surfaceId: "s6", catalogId: "basic" } },
    ])["s6"]!;
    expect(resolveA2uiNode(surface)).toBeNull();
    expect(resolveA2uiNode(surface, a2uiBasicFunctions, true)).toMatchObject({
      id: "root",
      pending: true,
    });
    const partial = applyA2uiMessage(
      { s6: surface },
      {
        version: "v0.9",
        updateComponents: {
          surfaceId: "s6",
          components: [{ id: "root", component: "Column", children: ["title", "root"] }],
        },
      },
    )["s6"]!;
    expect(resolveA2uiNode(partial)!.children).toEqual([]);
    expect(
      resolveA2uiNode(partial, a2uiBasicFunctions, true)!.children.map((node) => [
        node.id,
        node.pending,
      ]),
    ).toEqual([["title", true]]);
  });

  it("deletes a surface", () => {
    expect(run([...booking, { version: "v0.9", deleteSurface: { surfaceId: "s1" } }])).toEqual({});
  });
});

const proxy = (source: string, kind: string) =>
  kind === "image" ? `/media?u=${encodeURIComponent(source)}` : undefined;

describe("a2uiMediaUrl", () => {
  it("loads nothing unless the app's policy allows the URL", () => {
    const url = "https://cdn.example.com/a.png?q=1";
    expect(a2uiMediaUrl(url, "image")).toBeUndefined();
    expect(a2uiMediaUrl(url, "image", ["https://cdn.example.com"])).toBe(url);
    expect(a2uiMediaUrl(url, "image", ["https://example.com"])).toBeUndefined();
    expect(a2uiMediaUrl("/a.png", "image", ["https://cdn.example.com"])).toBeUndefined();
    expect(a2uiMediaUrl("data:image/png;base64,AA", "image", ["null"])).toBeUndefined();
    expect(a2uiMediaUrl({ path: "/a" }, "video", ["https://cdn.example.com"])).toBeUndefined();
    expect(a2uiMediaUrl(url, "image", proxy)).toBe(
      "/media?u=https%3A%2F%2Fcdn.example.com%2Fa.png%3Fq%3D1",
    );
    expect(a2uiMediaUrl(url, "audio", proxy)).toBeUndefined();
  });
});

describe("a2uiIcon", () => {
  it("maps every A2UI icon name onto a Culmen icon", () => {
    expect(Object.values(a2uiIcons).filter((name) => !iconNames.includes(name))).toEqual([]);
    expect(a2uiIcon("arrowBack")).toBe("arrow-left");
  });

  it("names no icon for an unknown name, an inherited key or a path", () => {
    expect([a2uiIcon("rocketLaunch"), a2uiIcon("toString"), a2uiIcon({ svgPath: "M0 0" })]).toEqual(
      [undefined, undefined, undefined],
    );
  });
});
