import { describe, expect, test } from "vitest";
import { defineSpec, type ComponentSpec } from "../index.ts";
import { createA2uiCatalog } from "./a2ui-catalog.ts";
import { generativeMarkdownGuide, parseGenerativeMarkdown } from "./generative-markdown.ts";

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
    '- <Plan title="text" [seats={number}] [columns={[{key: string, align?: "start"|"end"}] up to 5}] [rows={row[] up to 100}] [size="sm"|"md"]>Markdown and components <Plan.Footer>…</Plan.Footer></Plan> One plan.',
  );
});
