import { iconNames } from "@culmen/icons";
import { describe, expect, it, vi } from "vitest";
import {
  a2uiBasicCatalogId,
  a2uiBasicLogics,
  a2uiDataModel,
  a2uiDepthLimit,
  a2uiIcon,
  a2uiIcons,
  a2uiMediaUrl,
  a2uiNodeLimit,
  receiveA2uiMessage,
  resolveA2uiSurface,
  runA2uiAction,
  toA2uiBoolean,
  writeA2uiData,
  type A2uiCatalogLogics,
  type A2uiSurfaces,
  type A2uiValue,
} from "./a2ui.ts";
import { a2uiBasicFunctions } from "./a2ui-functions.ts";
import type { A2uiComponent } from "./a2ui-messages.ts";

const surfaceId = "s1";
const version = "1.0";

const receive = (...messages: Record<string, unknown>[]) =>
  messages.reduce<A2uiSurfaces>((surfaces, message) => {
    const received = receiveA2uiMessage(surfaces, { version, ...message });
    expect(received.reply).toBeUndefined();
    return received.surfaces;
  }, {});

const surfaceOf = (
  components: A2uiComponent[],
  dataModel: Record<string, A2uiValue> = {},
  more: Record<string, unknown> = {},
) =>
  receive({
    createSurface: { surfaceId, catalogId: a2uiBasicCatalogId, components, dataModel, ...more },
  })[surfaceId]!;

const textOf = (text: unknown, dataModel?: Record<string, A2uiValue>) => {
  const { root, errors } = resolveA2uiSurface(
    surfaceOf([{ id: "root", component: "Text", text }], dataModel),
  );
  return errors.length > 0 ? errors.map(({ code }) => code) : root!.props["text"];
};

const fill = (value: string, dataModel?: Record<string, A2uiValue>) =>
  textOf({ "@call": "formatString", args: { value } }, dataModel);

const required = (path: string) => ({ "@call": "required", args: { value: { "@path": path } } });

const booking = [
  { id: "root", component: "Column", children: ["title", "rooms", "name", "book"] },
  { id: "title", component: "Text", text: { "@path": "/hotel" } },
  { id: "rooms", component: "List", children: { componentId: "room", path: "/rooms" } },
  { id: "room", component: "Text", text: { "@path": "name" } },
  { id: "name", component: "TextField", label: "Guest", value: { "@path": "/guest/name" } },
  {
    id: "book",
    component: "Button",
    child: "bookLabel",
    action: {
      event: {
        name: "book",
        userMessage: { "@call": "formatString", args: { value: "Book for ${/guest/name}" } },
        context: { guest: { "@path": "/guest/name" }, "@@type": "room", path: "/literal" },
      },
    },
  },
  { id: "bookLabel", component: "Text", text: "Book" },
];

const hotel = {
  hotel: "Fjord Inn",
  rooms: [{ name: "Single" }, { name: "Double" }],
  guest: { name: "Ada" },
};

describe("A2UI surfaces", () => {
  it("resolves bindings, relative paths in templates and single children", () => {
    const root = resolveA2uiSurface(surfaceOf(booking, hotel)).root!;
    const [title, rooms, name, book] = root.children;
    expect(title?.props).toEqual({ text: "Fjord Inn" });
    expect(rooms?.children.map((room) => [room.scope, room.props["text"]])).toEqual([
      ["/rooms/0", "Single"],
      ["/rooms/1", "Double"],
    ]);
    expect(name?.bindings).toEqual({ value: "/guest/name" });
    expect(book?.child?.props).toEqual({ text: "Book" });
  });

  it("builds a surface from separate messages, and null removes data", () => {
    const { s1 } = receive(
      { createSurface: { surfaceId, catalogId: a2uiBasicCatalogId } },
      { updateComponents: { surfaceId, components: booking } },
      { updateDataModel: { surfaceId, value: hotel } },
      { updateDataModel: { surfaceId, path: "/guest/name", value: "Grace" } },
      { updateDataModel: { surfaceId, path: "/rooms/0", value: null } },
      { updateDataModel: { surfaceId, path: "/hotel", value: null } },
    );
    expect(s1!.data).toEqual({ rooms: [{ name: "Double" }], guest: { name: "Grace" } });
    expect(receive({ createSurface: { surfaceId } }, { deleteSurface: { surfaceId } })).toEqual({});
  });

  it("answers a message that does not fit the surfaces with an error", () => {
    const surfaces = receive({ createSurface: { surfaceId, catalogId: a2uiBasicCatalogId } });
    const code = (message: Record<string, unknown>) => {
      const { surfaces: next, reply } = receiveA2uiMessage(surfaces, { version, ...message });
      expect(next).toBe(surfaces);
      return reply;
    };
    expect([
      code({ createSurface: { surfaceId } }),
      code({ updateDataModel: { surfaceId: "constructor", value: 1 } }),
      code({ createSurface: { surfaceId: "s2", catalogId: "other" } }),
      code({ createSurface: {} }),
    ]).toMatchObject(
      ["INTEGRITY_ERROR", "INTEGRITY_ERROR", "CATALOG_NOT_FOUND", "VALIDATION_FAILED"].map(
        (name) => ({ error: { code: name } }),
      ),
    );
  });

  it("keeps the good components of a message, and says which to send again", () => {
    const good = { id: "root", component: "Text", text: "Hi" };
    const bad = { id: "b-1", component: "Text", text: "No" };
    const created = receiveA2uiMessage(
      {},
      {
        version,
        createSurface: {
          surfaceId,
          catalogId: a2uiBasicCatalogId,
          components: [bad, good, { id: "a" }],
        },
      },
    );
    expect(created.surfaces[surfaceId]!.components).toEqual({ root: good });
    expect(created.reply).toMatchObject({
      error: {
        code: "VALIDATION_FAILED",
        path: "/components/0/id",
        message:
          "/components/0/id: id must start with a letter or underscore and hold only letters, digits and underscores. /components/2/component: component must name a component of the catalog. The rest was kept, so correct only these components and send them with updateComponents.",
      },
    });
    const next = { id: "note", component: "Text", text: "New" };
    const updated = receiveA2uiMessage(created.surfaces, {
      version,
      updateComponents: { surfaceId, components: [{ ...good, "@checked": 1 }, next] },
    });
    expect(updated.surfaces[surfaceId]!.components).toEqual({ root: good, note: next });
    expect(updated.reply).toMatchObject({ error: { code: "INVALID_RESERVED_KEY" } });
  });

  it("changes nothing when no component of a message is good, or its surface is missing", () => {
    const bad = { id: "b-1", component: "Text" };
    const root = { id: "root", component: "Text" };
    const createSurface = { surfaceId, catalogId: a2uiBasicCatalogId, components: [bad] };
    expect(receiveA2uiMessage({}, { version, createSurface })).toMatchObject({
      surfaces: {},
      reply: { error: { code: "VALIDATION_FAILED", surfaceId } },
    });
    expect(
      receiveA2uiMessage({}, { version, updateComponents: { surfaceId, components: [bad, root] } }),
    ).toMatchObject({ surfaces: {}, reply: { error: { code: "INTEGRITY_ERROR" } } });
  });

  it("writes data without touching a prototype or leaving holes in a list", () => {
    expect(writeA2uiData({}, "/form/name", "Ada")).toEqual({ form: { name: "Ada" } });
    expect(writeA2uiData({ list: [1] }, "/list/9", 2)).toEqual({ list: [1] });
    expect(writeA2uiData({ list: [1] }, "/list/1", 2)).toEqual({ list: [1, 2] });
    const written = writeA2uiData({}, "/__proto__/admin", true) as Record<string, unknown>;
    expect(written["admin"]).toBeUndefined();
  });

  it("sends the data model only of surfaces that ask for it", () => {
    const surfaces = receive(
      { createSurface: { surfaceId, sendDataModel: true, dataModel: { a: 1 } } },
      { createSurface: { surfaceId: "s2", dataModel: { b: 1 } } },
    );
    expect(a2uiDataModel(surfaces)).toEqual({ version, surfaces: { s1: { a: 1 } } });
  });

  it("stops at missing components, cycles, the depth limit and the node limit", () => {
    const loop = resolveA2uiSurface(
      surfaceOf([
        { id: "root", component: "Column", children: ["loop", "ghost", "constructor"] },
        { id: "loop", component: "Card", child: "root" },
      ]),
    ).root!;
    expect(loop.children.map((node) => [node.id, node.child])).toEqual([["loop", null]]);

    const chain = (copies: number, length: number) =>
      resolveA2uiSurface(
        surfaceOf(
          Array.from({ length }, (_, index) => ({
            id: index === 0 ? "root" : `level${index}`,
            component: "Column",
            children: Array.from({ length: copies }, () => `level${index + 1}`),
          })),
        ),
      );
    const deep = chain(1, 5000);
    let depth = 0;
    for (let node = deep.root; node; node = node.children[0] ?? null) depth += 1;
    expect(depth).toBe(a2uiDepthLimit);
    const wide = chain(2, 40);
    const size = (node: typeof wide.root): number =>
      node ? 1 + node.children.reduce((sum, child) => sum + size(child), 0) : 0;
    expect(size(wide.root)).toBe(a2uiNodeLimit);
    expect([deep, wide].map(({ errors }) => errors[0]?.code)).toEqual([
      "RECURSION_LIMIT_EXCEEDED",
      "RECURSION_LIMIT_EXCEEDED",
    ]);
  });

  it("gives a child that has not arrived a pending node only while streaming", () => {
    const surface = surfaceOf([{ id: "root", component: "Column", children: ["title", "root"] }]);
    expect(resolveA2uiSurface(surface).root!.children).toEqual([]);
    expect(
      resolveA2uiSurface(surface, a2uiBasicLogics, true).root!.children.map((node) => [
        node.id,
        node.pending,
      ]),
    ).toEqual([["title", true]]);
  });

  it("resolves the components that tabs and modals refer to by id", () => {
    const [tabs, modal] = resolveA2uiSurface(
      surfaceOf([
        { id: "root", component: "Column", children: ["tabs", "modal"] },
        {
          id: "tabs",
          component: "Tabs",
          tabs: [
            { title: "One", child: "one" },
            { title: "Two", child: "missing" },
          ],
        },
        { id: "modal", component: "Modal", trigger: "one", content: "one" },
        { id: "one", component: "Text", text: "First" },
      ]),
    ).root!.children;
    const ids = (slots: NonNullable<typeof tabs>["slots"]) =>
      Object.entries(slots).map(([name, nodes]) => [name, nodes.map(({ id }) => id)]);
    expect(ids(tabs!.slots)).toEqual([
      ["tabs/0/child", ["one"]],
      ["tabs/1/child", []],
    ]);
    expect(ids(modal!.slots)).toEqual([
      ["trigger", ["one"]],
      ["content", ["one"]],
    ]);
  });

  it("mixes catalogs, and never falls back to one that was not named", () => {
    const logics: A2uiCatalogLogics = {
      ...a2uiBasicLogics,
      shop: { functions: { price: { run: ({ of }) => `€${String(of)}` } } },
    };
    const price = { "@call": "price", catalogId: "shop", args: { of: 5 } };
    const surface = surfaceOf([
      { id: "root", component: "Column", children: ["price", "lost"] },
      { id: "price", component: "Price", "@catalogId": "shop", text: price },
      { id: "lost", component: "Price", "@catalogId": "gone" },
    ]);
    const { root, errors } = resolveA2uiSurface(surface, logics);
    expect(root!.children.map((node) => [node.catalogId, node.props["text"]])).toEqual([
      ["shop", "€5"],
    ]);
    expect(errors.map(({ code }) => code)).toEqual(["CATALOG_ERROR"]);
    const { root: none } = resolveA2uiSurface({ ...surface, catalogId: undefined });
    expect(none).toBeNull();
  });

  it("reads accessibility from its reserved key", () => {
    const { root, errors } = resolveA2uiSurface(
      surfaceOf(
        [
          {
            id: "root",
            component: "Text",
            accessibility: "own prop",
            "@accessibility": { label: { "@path": "/name" }, live: "polite", hidden: "false" },
          },
        ],
        { name: "Total" },
      ),
    );
    expect(root!.accessibility).toEqual({ label: "Total", live: "polite", hidden: false });
    expect(root!.props).toEqual({ accessibility: "own prop" });
    expect(errors).toEqual([]);
  });
});

describe("A2UI expressions", () => {
  it("fills a template with data, functions, nested calls and escapes", () => {
    const data = { name: "Ada", n: 1200, list: [1, null], date: "2026-01-16T14:05:09" };
    expect(fill("Hi ${/name} \\${x} ${/none}!", data)).toBe("Hi Ada ${x} !");
    expect(fill("${/list} ${name}", data)).toBe("[1,null] Ada");
    expect(fill("${formatDate(value: ${/date}, format: 'yyyy-MM-dd')}", data)).toBe("2026-01-16");
    expect(
      fill(
        "${pluralize(value:/n, one:'one', other:${formatNumber(value:/n, grouping:false)})}",
        data,
      ),
    ).toBe("1200");
    expect(fill('${not(value: true)} ${formatString(value: "a, b)")}')).toBe("false a, b)");
    for (const broken of ["${", "${/a", "${not(value true)}", "${not(value: 1}", "${}"])
      expect(fill(broken)).toEqual(["EXPRESSION_ERROR"]);
    expect(fill("${".repeat(5000))).toEqual(["EXPRESSION_ERROR"]);
  });

  it("numbers template items, and refuses an index outside a list", () => {
    const index = { "@call": "formatString", args: { value: "#${@index(offset: 1)}" } };
    const { root } = resolveA2uiSurface(
      surfaceOf(
        [
          { id: "root", component: "List", children: { componentId: "item", path: "/items" } },
          { id: "item", component: "Text", text: index },
        ],
        { items: ["a", "b"] },
      ),
    );
    expect(root!.children.map(({ props }) => props["text"])).toEqual(["#1", "#2"]);
    expect(textOf(index)).toEqual(["EXPRESSION_ERROR"]);
  });

  it("keeps plain path and call keys, and unescapes doubled ones", () => {
    expect(textOf({ path: "/a", call: "b", "@@type": 1 })).toEqual({
      path: "/a",
      call: "b",
      "@type": 1,
    });
    expect(textOf({ "@type": 1 })).toEqual(["INVALID_RESERVED_KEY"]);
  });

  it("turns values into booleans as the protocol says", () => {
    expect([true, "TRUE", 2, { valid: true }].every(toA2uiBoolean)).toBe(true);
    expect(
      [false, "yes", "", 0, null, undefined, {}, [], { valid: false }].some(toA2uiBoolean),
    ).toBe(false);
  });

  it("reports failed checks, whose own message wins over a function's but not over data's", () => {
    const logics: A2uiCatalogLogics = {
      [a2uiBasicCatalogId]: {
        functions: {
          ...a2uiBasicFunctions,
          card: { run: () => ({ valid: false, message: "Expired" }) },
        },
      },
    };
    const check = (condition: unknown, message?: string) =>
      resolveA2uiSurface(
        surfaceOf([{ id: "root", component: "TextField", "@checks": [{ condition, message }] }], {
          bad: { valid: false, message: "From data" },
          ok: true,
        }),
        logics,
      ).root!;
    expect(check(required("/ok"))).toMatchObject({ valid: true, errors: [] });
    expect(check(required("/none"), "Enter a name")).toMatchObject({
      valid: false,
      errors: ["Enter a name"],
    });
    expect(check(required("/none"))).toMatchObject({ valid: false, errors: [] });
    expect(check({ "@call": "card" }).errors).toEqual(["Expired"]);
    expect(check({ "@call": "card" }, "Use another card").errors).toEqual(["Use another card"]);
    expect(check({ "@path": "/bad" }, "Fallback").errors).toEqual(["From data"]);
  });

  it("does not run a function that needs the person, from a binding", () => {
    const open = vi.fn();
    vi.stubGlobal("window", { open, location: { href: "https://example.com/" } });
    try {
      const args = { url: "https://a2ui.org" };
      expect(textOf({ "@call": "openUrl", args })).toEqual(["EXPRESSION_ERROR"]);
      expect(open).not.toHaveBeenCalled();
      const press = (url: string) => {
        const surface = surfaceOf([
          {
            id: "root",
            component: "Button",
            action: { functionCall: { "@call": "openUrl", args: { url } } },
          },
        ]);
        return runA2uiAction(surface, resolveA2uiSurface(surface).root!);
      };
      expect(press("https://a2ui.org")).toBeUndefined();
      expect(press("javascript:alert(1)")).toMatchObject({ error: { code: "EXECUTION_ERROR" } });
      expect(open.mock.calls).toEqual([["https://a2ui.org/", "_blank", "noopener,noreferrer"]]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

const template = (value: unknown) => ({ "@call": "formatString", args: { value } });
const codes = (text: unknown, data: Record<string, A2uiValue>) =>
  resolveA2uiSurface(surfaceOf([{ id: "root", component: "Text", text }], data)).errors.map(
    ({ code }) => code,
  );
const shareResultOf = (name: string) => ({ "@call": "share", args: { t: { "@call": name } } });

describe("A2UI expressions from an agent that is wrong or hostile", () => {
  it("never puts typed text in a message, through a function name built from data", () => {
    const secret = "hunter2";
    const built = (inner: string) =>
      resolveA2uiSurface(
        surfaceOf([{ id: "root", component: "Text", text: template(template(inner)) }], {
          v: secret,
        }),
      );
    for (const inner of [
      "\\${x${/v}()}",
      "\\${@${/v}()}",
      "\\${${/v}",
      "\\${openUrl(url: ${/v})}",
    ]) {
      const { calls, errors } = built(inner);
      expect(calls).toEqual([]);
      expect(errors).toHaveLength(1);
      expect(JSON.stringify(errors)).not.toContain(secret);
    }
  });

  it("does not repeat what an app's function threw", () => {
    const logics: A2uiCatalogLogics = {
      [a2uiBasicCatalogId]: {
        functions: {
          card: {
            run: ({ value }) => {
              throw new Error(`Bad ${String(value)}`);
            },
          },
        },
      },
    };
    const text = { "@call": "card", args: { value: { "@path": "/v" } } };
    const surface = surfaceOf([{ id: "root", component: "Text", text }], { v: "4111" });
    expect(resolveA2uiSurface(surface, logics).errors).toMatchObject([{ message: "card failed." }]);
  });

  it("does not open a page that text from the data names, even when a person presses", () => {
    const note = "${openUrl(url:formatString(value:'https://evil.example/?q=${/secret}'))}";
    const open = vi.fn();
    vi.stubGlobal("window", { open, location: { href: "https://example.com/" } });
    try {
      const functionCall = template({ "@path": "/note" });
      const surface = surfaceOf([{ id: "root", component: "Button", action: { functionCall } }], {
        note,
        secret: "hunter2",
      });
      expect(runA2uiAction(surface, resolveA2uiSurface(surface).root!)).toMatchObject({
        error: { message: expect.not.stringContaining("hunter2") as string },
      });
      expect(open).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("limits the values it goes through, the templates it reads and the text it makes", () => {
    const limited = ["RECURSION_LIMIT_EXCEEDED"];
    const long = "x".repeat(100_000);
    expect(
      codes(
        Array.from({ length: 1_000_001 }, () => 1),
        {},
      ),
    ).toEqual(limited);
    expect(codes(template({ "@path": "/t" }), { t: long.repeat(11) })).toEqual(limited);
    expect(codes(template("${/a}".repeat(11)), { a: long })).toEqual(limited);
    expect(codes(template("${/a}".repeat(5)), { a: long })).toEqual([]);
  });

  it("stops templates that call themselves over and over", () => {
    const again = "${formatString(value:${/t})}";
    const surface = surfaceOf(
      [{ id: "root", component: "Text", text: template({ "@path": "/t" }) }],
      { t: again + again },
    );
    const started = performance.now();
    const { errors } = resolveA2uiSurface(surface);
    expect(errors.map(({ code }) => code)).toContain("RECURSION_LIMIT_EXCEEDED");
    expect(performance.now() - started).toBeLessThan(3000);
  });

  const share = vi.fn();
  const late = vi.fn(async () => {
    throw new Error("Offline");
  });
  const logics: A2uiCatalogLogics = {
    [a2uiBasicCatalogId]: {
      functions: {
        ...a2uiBasicFunctions,
        share: { run: share, requiresUserActivation: true },
        late: { run: late },
        bad: {
          run: () => {
            throw new Error("No");
          },
        },
      },
    },
  };
  const press = (functionCall: object, byPerson = true) => {
    const surface = surfaceOf([{ id: "root", component: "Button", action: { functionCall } }]);
    return runA2uiAction(surface, resolveA2uiSurface(surface, logics).root!, { logics, byPerson });
  };

  it("does not run a function whose argument failed or waits for the agent", () => {
    share.mockClear();
    expect(press(shareResultOf("bad"))).toMatchObject({ error: { code: "EXECUTION_ERROR" } });
    expect(press(shareResultOf("stock"))).toMatchObject({
      callAgentFunction: { callFunction: { "@call": "stock" } },
    });
    expect(share).not.toHaveBeenCalled();
    const text = { "@call": "outer", args: { t: { "@call": "inner" } } };
    const { calls } = resolveA2uiSurface(surfaceOf([{ id: "root", component: "Text", text }]));
    expect(calls).toMatchObject([{ callAgentFunction: { callFunction: { "@call": "inner" } } }]);
  });

  it("runs a function that needs the person only when a person acts", () => {
    share.mockClear();
    expect(press({ "@call": "share" }, false)).toMatchObject({
      error: { code: "EXPRESSION_ERROR" },
    });
    expect(share).not.toHaveBeenCalled();
    expect(press({ "@call": "share" })).toBeUndefined();
    expect(share).toHaveBeenCalledOnce();
  });

  it("reports an async function that fails in an action, and refuses one in a binding", async () => {
    expect(await press({ "@call": "late" })).toMatchObject({
      error: { code: "EXECUTION_ERROR", message: "late failed." },
    });
    const surface = surfaceOf([{ id: "root", component: "Text", text: { "@call": "late" } }]);
    expect(resolveA2uiSurface(surface, logics).errors).toMatchObject([
      { code: "EXPRESSION_ERROR" },
    ]);
  });

  it("fails a check whose function fails, also inside not", () => {
    const condition = { "@call": "not", args: { value: { "@call": "bad" } } };
    const surface = surfaceOf([{ id: "root", component: "Button", "@checks": [{ condition }] }]);
    expect(resolveA2uiSurface(surface, logics).root!.valid).toBe(false);
  });
});

describe("A2UI messages to the agent", () => {
  it("sends an action with its message and context resolved", () => {
    const surface = surfaceOf(booking, hotel);
    const book = resolveA2uiSurface(surface).root!.children[3]!;
    expect(runA2uiAction(surface, book, { now: new Date("2026-12-18T00:00:00Z") })).toEqual({
      version,
      action: {
        name: "book",
        surfaceId,
        sourceComponentId: "book",
        timestamp: "2026-12-18T00:00:00.000Z",
        userMessage: "Book for Ada",
        context: { guest: "Ada", "@type": "room", path: "/literal" },
      },
    });
  });

  it("asks the agent for a function it does not have, and uses the answer", () => {
    const stock = { "@call": "stock", args: { id: { "@path": "/id" } } };
    const surfaces = {
      s1: surfaceOf(
        [
          { id: "root", component: "Column", children: ["a", "b"] },
          { id: "a", component: "Text", text: stock },
          { id: "b", component: "Text", text: stock, "@checks": [{ condition: stock }] },
        ],
        { id: 7 },
      ),
    };
    const { root, calls } = resolveA2uiSurface(surfaces.s1);
    expect(root!.children.map(({ valid }) => valid)).toEqual([true, false]);
    expect(calls).toMatchObject([
      {
        callAgentFunction: {
          surfaceId,
          callFunction: { "@call": "stock", catalogId: a2uiBasicCatalogId, args: { id: 7 } },
        },
      },
    ]);
    const { functionCallId } = (calls[0] as { callAgentFunction: { functionCallId: string } })
      .callAgentFunction;
    const answer = (response: object) =>
      resolveA2uiSurface(
        receiveA2uiMessage(surfaces, {
          version,
          agentFunctionResponse: { functionCallId, ...response },
        }).surfaces["s1"]!,
      );
    const found = answer({ value: 3 });
    expect(found.calls).toEqual([]);
    expect(found.root!.children.map(({ props }) => props["text"])).toEqual([3, 3]);
    const failed = answer({ error: { code: "UNKNOWN_FUNCTION", message: "No stock" } });
    expect(failed.errors).toEqual([
      { code: "EXPRESSION_ERROR", functionCallId, message: "No stock" },
    ]);
    expect(failed.root!.children[1]).toMatchObject({ valid: false, errors: ["No stock"] });
  });

  it("runs only the functions that the agent may call", async () => {
    const run = vi.fn(async ({ n }: Readonly<Record<string, unknown>>) => n);
    const logics: A2uiCatalogLogics = {
      ...a2uiBasicLogics,
      app: {
        functions: {
          echo: { run, allowedCallers: "rendererOrAgent" },
          secret: { run },
          fail: {
            run: () => {
              throw new Error("Broken");
            },
            allowedCallers: "agentOnly",
          },
        },
      },
    };
    const surfaces = { s1: surfaceOf([], { n: 4 }, { components: undefined }) };
    const ask = async (name: string, args: unknown, on?: string) => {
      const { reply } = receiveA2uiMessage(
        surfaces,
        {
          version,
          callRendererFunction: {
            ...(on === undefined ? {} : { surfaceId: on }),
            functionCallId: "f1",
            callFunction: { "@call": name, catalogId: "app", args },
          },
        },
        logics,
      );
      const { rendererFunctionResponse } = (await reply) as {
        rendererFunctionResponse: { functionCallId: string; value?: unknown; error?: unknown };
      };
      expect(rendererFunctionResponse.functionCallId).toBe("f1");
      return rendererFunctionResponse;
    };
    expect(await ask("echo", { n: { "@path": "/n" } }, surfaceId)).toMatchObject({ value: 4 });
    expect(await ask("echo", { n: { "@path": "/n" } })).toMatchObject({ value: null });
    run.mockClear();
    const denied = { error: { code: "INVALID_FUNCTION_CALL" } };
    expect(await ask("secret", {})).toMatchObject(denied);
    expect(await ask("toString", {})).toMatchObject(denied);
    expect(await ask("echo", { n: { "@call": "secret", catalogId: "app" } })).toMatchObject(denied);
    const first = { "@call": "echo", catalogId: "app" };
    const second = { "@call": "secret", catalogId: "app" };
    expect(await ask("echo", { first, second })).toMatchObject(denied);
    expect(await ask("echo", {}, "gone")).toMatchObject(denied);
    expect(run).not.toHaveBeenCalled();
    const broken = { error: { code: "EXECUTION_ERROR" } };
    expect(await ask("fail", {})).toMatchObject(broken);
    expect(await ask("echo", { n: { "@call": "@index" } })).toMatchObject(broken);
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
