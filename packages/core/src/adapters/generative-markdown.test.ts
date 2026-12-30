import { describe, expect, test } from "vitest";
import { defineSpec, type ComponentSpec } from "../index.ts";
import { createA2uiCatalog } from "./a2ui-catalog.ts";
import { a2uiBasicFunctions } from "./a2ui-functions.ts";
import { a2uiSlots } from "./a2ui-props.ts";
import { resolveA2uiSurface } from "./a2ui.ts";
import {
  checkGenerativeMarkdown,
  generativeMarkdownGuide,
  parseGenerativeMarkdown,
} from "./generative-markdown.ts";

const names = new Set(["Badge", "Button", "Card", "Chart", "Tabs"]);
const slots = { Card: ["children", "footer"], Tabs: ["items/*/content"] };

const outline = (source: string, streaming = false) => {
  const { components } = parseGenerativeMarkdown(source, { names, slots, streaming });
  const show = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(show);
    if (typeof value === "string" && Object.hasOwn(components, value)) {
      const { id: _, component, text, ...props } = components[value]!;
      return component === "#text" ? text : [component, show(props)];
    }
    return typeof value === "object" && value !== null
      ? Object.fromEntries(Object.entries(value).map(([name, item]) => [name, show(item)]))
      : value;
  };
  return (components["root"]!["children"] as string[]).map((id) =>
    Object.hasOwn(components, id) ? show(id) : "pending",
  );
};

describe("parseGenerativeMarkdown", () => {
  test("reads text, numbers, lists and records, also as JavaScript writes them", () => {
    expect(
      outline(
        String.raw`<Chart title="A &gt; B" note='Its' />
<Chart wide max={-1.5e2} rows={[{day: 'Mon', "n": 1,}, null]} label={"a\n\u0041\""} />`,
      ),
    ).toEqual([
      ["Chart", { title: "A &gt; B", note: "Its" }],
      ["Chart", { wide: true, max: -150, rows: [{ day: "Mon", n: 1 }, null], label: 'a\nA"' }],
    ]);
  });

  test("nests Markdown and components, without the indent of the tag", () => {
    expect(
      outline(
        `Before\n\n<Card title="Solo">\n  **$9**\n\n  - a\n    - b\n  <Badge>New</Badge><Badge>Hot\n  deal</Badge>\n</Card>\nAfter`,
      ),
    ).toEqual([
      "Before\n\n",
      [
        "Card",
        {
          title: "Solo",
          children: [
            "\n**$9**\n\n- a\n  - b\n",
            ["Badge", { children: "New" }],
            ["Badge", { children: "Hot deal" }],
          ],
        },
      ],
      "\nAfter",
    ]);
  });

  test("fills a component's other places from nested tags or text", () => {
    expect(
      outline(
        `<Card footer="Ends soon">x</Card><Card>x\n<Card.Footer><Button action="buy">Buy</Button></Card.Footer></Card>`,
      ),
    ).toEqual([
      ["Card", { footer: ["Ends soon"], children: ["x"] }],
      [
        "Card",
        {
          children: ["x\n"],
          footer: [["Button", { action: { event: { name: "buy" } }, children: "Buy" }]],
        },
      ],
    ]);
    const tabs = ["Tabs", { items: [{ value: "a", content: ["*One*"] }] }];
    expect(
      outline(
        `<Tabs><Tabs.Item value="a">*One*</Tabs.Item></Tabs><Tabs items={[{value: "a", content: "*One*"}]} />`,
      ),
    ).toEqual([tabs, tabs]);
  });

  test("names checks and labels as the surface does", () => {
    expect(outline(`<Button aria-label="Buy" checks={[]} id="root" component="Card" />`)).toEqual([
      ["Button", { "@checks": [], "@accessibility": { label: "Buy" } }],
    ]);
  });

  test.each([
    "Use `<Badge>` or a <Badge>New</Badge> here",
    "```html\n<Badge>New</Badge>\n```",
    "<Missing a='b' />",
    "<constructor />",
    "<Badge a={1 + 1} />",
    "<Badge a={alert()} />",
    "<Badge a={`x`} />",
    "<Badge onclick=alert />",
    "<Tabs.Item value='a' />",
    '<Card title="never closed>\n\nThe rest of the answer',
    `<Chart a={${"[".repeat(40)}${"]".repeat(40)}} />`,
  ])("leaves %j as text", (source) => {
    expect(outline(source).join("")).toBe(source);
  });

  test("keeps a component's content to what stands between its tags", () => {
    expect(outline("<Tabs id='a' children='b' /><Card>Write `</Card>` last</Card>")).toEqual([
      ["Tabs", {}],
      ["Card", { children: ["Write `</Card>` last"] }],
    ]);
  });

  test("takes a part only inside its own component", () => {
    const parts = "<Chart.Footer>a</Chart.Footer><Card.Item>b</Card.Item>";
    expect(outline(`<Card>${parts}</Card>`)).toEqual([["Card", { children: [parts] }]]);
  });

  test("leaves tags that nest too deeply as text", () => {
    const { components } = parseGenerativeMarkdown("<Card>".repeat(45), { names, slots });
    const parts = Object.values(components);
    expect(parts.filter(({ component }) => component === "Card")).toHaveLength(40);
    expect(parts.find(({ component }) => component === "#text")).toMatchObject({
      text: "<Card>".repeat(5),
    });
  });

  test("goes on after a tag that is not valid, and closes what the agent left open", () => {
    expect(outline(`<Card title=!>\n<Badge>New</Badge>\n<Card>\nOpen`)).toEqual([
      "<Card title=!>\n",
      ["Badge", { children: "New" }],
      ["Card", { children: ["\nOpen"] }],
    ]);
  });

  test("shows a placeholder for a tag that has not arrived whole, and no half tags", () => {
    expect(outline(`Hi\n<Card title="So`, true)).toEqual(["Hi\n", "pending"]);
    expect(outline(`Hi\n<Ca`, true)).toEqual(["Hi\n"]);
    expect(outline(`<Badge>New</Bad`, true)).toEqual([["Badge", { children: "New" }]]);
    expect(outline(`Hi <Ca`)).toEqual(["Hi <Ca"]);
  });

  test("leaves out a tag that was cut off when the person stopped the answer", () => {
    for (const cut of [`title="So`, `data={[{ "month": "May", `, ``, `data={[1, 2]`])
      expect(outline(`Hi\n<Chart ${cut}`)).toEqual(["Hi\n"]);
    expect(outline(`<Card>\nIn\n<Chart data={[1,`)).toEqual([["Card", { children: ["\nIn\n"] }]]);
  });

  test("keeps each part's id as the answer grows", () => {
    const source = `One\n<Card title="A">\nText\n<Badge>New</Badge>\n</Card>\n<Tabs><Tabs.Item value="a">x</Tabs.Item></Tabs>\nEnd`;
    const seen = new Map<string, string>();
    for (let end = 0; end <= source.length; end += 1) {
      const { components } = parseGenerativeMarkdown(source.slice(0, end), {
        names,
        slots,
        streaming: true,
      });
      for (const { id, component } of Object.values(components)) {
        expect(seen.get(id) ?? component).toBe(component);
        seen.set(id, component);
      }
    }
  });

  test.each([
    '<Card title="',
    "<Card a={[",
    "<Card>",
    "</Card>",
    "<Badge b=' a=\"\n",
    " ",
    "`<Card>",
    "<Card></Card>",
    "<Tabs>",
  ])("reads 200,000 characters of %j in time", (part) => {
    const started = performance.now();
    for (const streaming of [true, false])
      parseGenerativeMarkdown(part.repeat(Math.ceil(200_000 / part.length)), {
        names,
        slots,
        streaming,
      });
    expect(performance.now() - started).toBeLessThan(2000);
  });
});

const specs = Object.values(
  import.meta.glob<ComponentSpec>("../specs/*.ts", { eager: true, import: "default" }),
);

test("the guide lists the components of the catalogue in a third of its size", () => {
  const catalog = createA2uiCatalog(specs);
  const guide = generativeMarkdownGuide(specs);
  expect(guide.match(/^- <\w+/gm)!.map((line) => line.slice(3))).toEqual(
    Object.keys(catalog.components).filter((name) => name !== "Markdown"),
  );
  expect(guide.length).toBeLessThan(JSON.stringify(catalog).length / 3);
});

test("a Markdown tag is no component, because the text around it is Markdown already", () => {
  const source = "<Markdown>\n\n- Free\n- Team\n\n</Markdown>";
  const { components } = parseGenerativeMarkdown(source, { names: new Set(["Markdown"]) });
  expect(Object.values(components).map(({ component }) => component)).not.toContain("Markdown");
  expect(JSON.stringify(components)).toContain("- Free\\n- Team");
});

test("the guide says what each attribute takes", () => {
  const spec = defineSpec({
    ...specs.find(({ name }) => name === "Card")!,
    name: "Plan",
    summary: "One plan. More about it.",
    data: {
      title: { type: "content", required: true, holds: "" },
      seats: { type: "number", holds: "" },
      columns: {
        type: "list",
        of: {
          key: { type: "string", required: true, holds: "" },
          align: { type: "option", options: ["start", "end"], holds: "" },
        },
        most: 5,
        holds: "",
      },
      rows: { type: "list", of: "row", most: 100, holds: "" },
      children: { type: "components", holds: "" },
      footer: { type: "components", holds: "" },
    },
    props: { size: { type: ["sm", "md"], default: "sm" } },
  });
  expect(generativeMarkdownGuide([spec]).split("\n").at(-1)).toBe(
    '- <Plan title="text" [seats={number}] [columns={[{key: string, align?: "start"|"end"}] up to 5}] [rows={row[] up to 100}] [size="sm"|"md"]><Plan.Footer>…</Plan.Footer> Markdown and components</Plan> One plan.',
  );
});

const guideLines = new Map(
  generativeMarkdownGuide(specs)
    .split("\n")
    .flatMap((line) => {
      const name = /^- <(\w+)/.exec(line)?.[1];
      return name === undefined ? [] : [[name, line.slice(2)] as const];
    }),
);

const usableSlots = Object.fromEntries(specs.map((spec) => [spec.name, a2uiSlots(spec)]));

const choose = (written: string, isFull: boolean) => {
  let chosen = "";
  let at = 0;
  while (at < written.length) {
    if (!/^ \[[\w-]+=/.test(written.slice(at))) {
      chosen += written[at];
      at += 1;
      continue;
    }
    let end = at + 1;
    for (let depth = 0; ; end += 1) {
      if (written[end] === "[") depth += 1;
      if (written[end] === "]") depth -= 1;
      if (depth === 0) break;
    }
    if (isFull) chosen += ` ${written.slice(at + 2, end)}`;
    at = end + 1;
  }
  return chosen;
};

const nest = (fields: string, levels: number): string =>
  fields.replace(/, children\?: \[same fields, \d levels? deep\]/, () =>
    levels === 0 ? "" : `, children: [{${nest(fields, levels - 1)}}]`,
  );

const concrete = (line: string, isFull: boolean) => {
  const end = /^<(\w+)/.exec(line)![1]!;
  const closing = line.indexOf(`</${end}>`);
  const signature = line.slice(
    0,
    closing === -1 ? line.indexOf(" /> ") + 3 : closing + end.length + 3,
  );
  return choose(signature, isFull)
    .replace(
      /\{\[\{(.*?\[same fields, (\d) levels? deep\].*?)\}\]\}/,
      (_, fields: string, levels: string) => `{[{${nest(fields, Number(levels))}}]}`,
    )
    .replace(/("[^"]*")(?:\|"[^"]*")+/g, "$1")
    .replace(/(\{\d\})(?:\|\{\d\})+/g, "$1")
    .replace(/ up to \d+/g, "")
    .replace(/=ICON/g, '="add"')
    .replace(/(\w)\?: /g, "$1: ")
    .replace(/(: |\{)(string|number|boolean|url|row|ICON)(\[\])?(?=[,}])/g, (...found) => {
      const [, before, type, list] = found as unknown as [string, string, string, string?];
      const value = { number: "1", boolean: "true", row: '{month: "May", sales: 12}' }[type];
      const item = value ?? (type === "ICON" ? '"add"' : '"a"');
      return `${before}${list === undefined ? item : `[${item}]`}`;
    })
    .replaceAll("</Tabs.Item> …", '</Tabs.Item><Tabs.Item value="b" label="B">b</Tabs.Item>')
    .replaceAll("> …</", "></")
    .replaceAll("/…", "/a");
};

const attributesIn = (line: string) =>
  [
    ...choose(line, true)
      .split(">", 1)[0]!
      .matchAll(/ ([\w-]+)=/g),
  ].map(([, name]) => name!);

describe.each([...guideLines])("the guide's tag for %s", (name, line) => {
  test.each([
    ["every attribute", true],
    ["only what it needs", false],
  ])("works with %s", (_, isFull) => {
    const source = concrete(line, isFull);
    expect(source).not.toMatch(/…"|ICON|\?:|same fields/);
    expect(checkGenerativeMarkdown(source, specs)).toEqual([]);
    const { components } = parseGenerativeMarkdown(source, {
      names: new Set(guideLines.keys()),
      slots: usableSlots,
    });
    const top = components["root"]!["children"] as string[];
    expect(top.map((id) => components[id]!.component)).toEqual([name]);
    const written = components[top[0]!]!;
    for (const [, bound] of source.matchAll(/ ([\w-]+)=\{\{"@path"/g))
      expect(written[bound!]).toEqual({ "@path": "/a" });
    const { root } = resolveA2uiSurface(
      { id: "s", catalogId: "c", sendDataModel: false, data: {}, components },
      { c: { functions: a2uiBasicFunctions, slots: { ...usableSlots, "#root": ["children"] } } },
    );
    const filled = Object.entries(root!.slots["children"]![0]!.slots);
    expect(new Set(filled.map(([path]) => path.replace(/\d+/, "*")))).toEqual(
      new Set(usableSlots[name]),
    );
    expect(filled.filter(([, nodes]) => nodes.length === 0)).toEqual([]);
    for (const { component, text } of Object.values(components))
      if (component === "#text") expect(text).not.toContain("<");
  });

  test("lists each attribute once", () => {
    const listed = attributesIn(line);
    expect(listed).toEqual([...new Set(listed)]);
  });
});

test("the guide shows how lists nest", () => {
  expect(guideLines.get("ArtifactPanel")).toContain("views?: [{value: string, label: string}]}]}");
  expect(guideLines.get("FlowWalkthrough")).toContain("next?: [{to: string, label?: string}]}]}");
  expect(guideLines.get("RunTree")).toContain("children?: [same fields, 2 levels deep]}]}");
  const [...lines] = guideLines.values();
  expect(lines.filter((line) => /: list\b/.test(line))).toEqual([]);
});

test("the guide shows a part for each item that holds components, and no state the data cannot hold", () => {
  expect(guideLines.get("Accordion")).toContain(
    '><Accordion.Item value="text" label="text" [disabled={boolean}]>Markdown and components</Accordion.Item> …</Accordion>',
  );
  expect(attributesIn(guideLines.get("Tabs")!)).toEqual([
    "label",
    "orientation",
    "activation",
    "value",
  ]);
  expect(attributesIn(guideLines.get("DataTable")!)).toEqual(
    expect.not.arrayContaining(["sort", "columnWidths"]),
  );
});

test("the guide names the icons once", () => {
  expect(generativeMarkdownGuide(specs).split('"external-link"')).toHaveLength(2);
  expect(generativeMarkdownGuide(specs.filter(({ name }) => name === "Badge"))).not.toContain(
    "ICON",
  );
});

test("the guide lists the data of the app, and explains checks only when a component takes them", () => {
  const badge = specs.filter(({ name }) => name === "Badge");
  expect(generativeMarkdownGuide(badge)).not.toMatch(/already has|checks=/);
  expect(
    generativeMarkdownGuide(badge, { data: { "/orders": "A row for each order: month, sales" } }),
  ).toContain("\n- /orders: A row for each order: month, sales\n- <Badge");
  expect(generativeMarkdownGuide(specs)).toContain(
    "required(value), regex(value, pattern), length(value, min, max), numeric(value, min, max), email(value)",
  );
});

test("the check the guide shows disables a button until the data passes", () => {
  const guide = generativeMarkdownGuide(specs);
  const checks = /checks=\{(\[.*?\])\}\./.exec(guide)![0].slice(0, -1);
  const source = `<Button action="send" ${checks}>Send</Button>`;
  const { components } = parseGenerativeMarkdown(source, { names });
  const send = (email: string) =>
    resolveA2uiSurface(
      { id: "s", catalogId: "c", sendDataModel: false, data: { email }, components },
      { c: { functions: a2uiBasicFunctions, slots: { "#root": ["children"] } } },
    ).root!.slots["children"]![0]!;
  expect(send("")).toMatchObject({ valid: false, errors: ["Enter your email."] });
  expect(send("ada@example.com").valid).toBe(true);
  expect(checkGenerativeMarkdown(source, specs)).toEqual([]);
});

const problems = (source: string) =>
  checkGenerativeMarkdown(source, specs).map(({ message }) => message);

describe("checkGenerativeMarkdown", () => {
  test("names the tag, the line and what to write instead, in the order of the response", () => {
    expect(
      problems(`Hi

<Crad title="A">x</Crad>
<Card titel="A">
  <Badge variant="nope">New</Badge>
</Card>
<Button>Go</Button>`),
    ).toEqual([
      "<Crad> on line 3: There is no such component. Use only the components of the guide.",
      "<Card> on line 4: titel is not known. Known: aria-label, title, description, footer.",
      '<Badge> on line 5: variant takes one of neutral, accent, success, warning, danger, not "nope".',
      "<Button> on line 7: action is required: a string. Presses the button, as a click does.",
    ]);
  });

  test.each([
    ["<Badge a={1 + 1}>New</Badge>", 'cannot be read from "+ 1}>New</Badge>" on'],
    ["Hi\n<Alert title={[1,", "The tag does not end."],
    ["<Card>\nOpen", "End it with </Card>."],
    ["<Card>\n<Card.Footer>Open\n</Card>", "<Card.Footer> on line 2: The tag is never closed."],
    ["<Badge>New", "End it with </Badge>."],
    ["<Card><Card.Item>x</Card.Item></Card>", "There is no such part here."],
    ["<Separator>x</Separator>", "It takes nothing between its tags."],
    ["<Badge />", "It needs text between its tags."],
    [
      '<Tabs label="Plans" items={[{"value": "a", "content": "x"}]} />',
      "items[0].label is required",
    ],
    ['<Button action="a" error="No">Go</Button>', "error is not known."],
    ["<Button action>Go</Button>", "action takes a name"],
    ["<Button action={null}>Go</Button>", "action is required"],
    ['<Button action={{"event": "buy"}}>Go</Button>', "action takes a name"],
    ['<Button action="a" checks="required">Go</Button>', "checks takes a list"],
    [
      '<Button action="a" checks={[{"condition": {"@call": "minLength"}, "message": "No"}]}>Go</Button>',
      'There is no "minLength" function.',
    ],
    ['<Tabs label="Plans" items={{"@path": "/tabs"}} />', "items takes a list that is written out"],
    ["<Badge><Icon /> New</Badge>", "so <Icon> shows as text"],
    ["<Card footer={5}>x</Card>", "footer takes text here"],
    [
      '<Card footer="Ends <Badge>soon</Badge>">x</Card>',
      "footer takes text here, so <Badge> shows as text. Write anything else inside <Card.Footer>.",
    ],
    [
      '<Tabs label="P" items={[{"value":"a","label":"A","content":{"component":"Card"}}]} />',
      "items[0].content takes text here. Write anything else inside <Tabs.Item>, one for each item in place of items.",
    ],
    [
      '<Tabs label="P" items={[{"value":"a","label":"A","content":"a"},{"value":"b","label":"B","content":"<Badge>x</Badge>"}]} />',
      "items[1].content takes text here, so <Badge> shows as text. Write anything else inside <Tabs.Item>",
    ],
    [
      '<Accordion items={[{"value":"a","label":"A","content":["x", {"component":"Card"}]}]} />',
      "items[0].content takes text here. Write anything else inside <Accordion.Item>",
    ],
    [
      '<Tabs label="P" items={[{"value":"a","label":"A","content":{"@path":"/a"}}]} />',
      "items[0].content takes text here.",
    ],
    [
      '<Tabs label="P" items={[{"value":"a","label":"A","content":null}]} />',
      "items[0].content is required",
    ],
    [
      '<Tabs label="P"><Tabs.Item value="a" label="A" content="x" /></Tabs>',
      "What it shows goes between its tags, not in an attribute: <Tabs.Item>…</Tabs.Item>.",
    ],
    [
      "<Card><Card.Footer>A</Card.Footer><Card.Footer>B</Card.Footer></Card>",
      "only the last one shows",
    ],
    ['<Card><Card.Footer align="end">A</Card.Footer></Card>', "takes no attributes"],
    ['<Card children="hello" />', "children is not known"],
    ['<NumberField label="Seats" value="many" />', 'value takes a number, not "many"'],
    [
      '<Tabs label="A" items={[{"value": {"@path": "/v"}, "label": "A", "content": "x"}, {"value": "b", "content": "y"}]} />',
      "items[1].label is required",
    ],
  ])("reports %j", (source, message) => {
    expect(problems(source)).toEqual([expect.stringContaining(message)]);
  });

  test("takes the functions of an app's own catalog", () => {
    const source = '<Badge variant={{"@call": "toneOf", "args": {}}}>New</Badge>';
    expect(checkGenerativeMarkdown(source, specs, { functions: { toneOf: {} } })).toEqual([]);
    expect(problems(source)).toHaveLength(1);
  });

  test("keeps the report short", () => {
    const long = problems(`<Badge variant="${"a".repeat(5000)}">New</Badge>\n`.repeat(60));
    expect(long).toHaveLength(50);
    expect(long[0]!.length).toBeLessThan(500);
  });

  test("reports a tag inside 40 others", () => {
    const source = `${"<Card>".repeat(40)}<Badge>New</Badge>${"</Card>".repeat(40)}`;
    expect(problems(source)).toEqual([expect.stringContaining("inside 40 others")]);
  });

  test.each([
    "Use `<Crad>` or a <Crad> here",
    "```html\n<Crad>New</Crad>\n```",
    '<NumberField label="Seats" min="1" max={10} value={{"@path": "/seats"}} />',
    '<TextField aria-label="Name" value={{"@path": "/name"}} />',
    '<Badge variant={{"@path": "/tone"}}>New</Badge>',
    '<Card title="Team">\n  Ten people.\n  <Card.Footer>Ends soon</Card.Footer>\n</Card>',
    '<Tabs label="Plans"><Tabs.Item value="a" label="A">*One*</Tabs.Item></Tabs>',
    '<Button action={{"event": {"name": "buy"}}} aria-label="Buy" size={null}>Buy</Button>',
    '<Button action="buy" disabled="True" loading={0}>Buy</Button>',
    '<Card footer="Ends soon">x</Card>',
    "<Badge>`<Icon />`</Badge>",
    '<Card footer="Write `<Badge>`, or Map<Key>">x</Card>',
    '<Card footer="Returns Array<Message>">x</Card>',
    '<Tabs label="P" items={[{"value":"a","label":"A","content":"~~~html\\n<Badge>x</Badge>\\n~~~"}]} />',
    '<Tabs label="P" items={[{"value":"a","label":"A","content":"**One**, `<Badge>x</Badge>` and a < B"}]} />',
    '<Tabs label="P" items={[{"value":"a","label":"A","content":["One", "Two"]}]} />',
  ])("reports nothing for %j", (source) => {
    expect(problems(source)).toEqual([]);
  });

  test.each(["<Crad ", "<Badge>", "<Card>", "<Badge a={!}>\n", "<Badge/>"])(
    "checks 200,000 characters of %j in time",
    (part) => {
      const started = performance.now();
      checkGenerativeMarkdown(part.repeat(Math.ceil(200_000 / part.length)), specs);
      expect(performance.now() - started).toBeLessThan(2000);
    },
  );
});
