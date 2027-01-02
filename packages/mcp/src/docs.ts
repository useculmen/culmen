import {
  blocks,
  categories,
  dataType,
  messages,
  stateProps,
  type BlockSpec,
  type ComponentSpec,
  type DataSpec,
  type Message,
  type MessageKey,
} from "@culmen/core";
import { declaringId, describeProp, isIconType, type Part } from "./api.ts";
import { find, inFramework, type Entry, type Framework } from "./catalog.ts";

export const sectionNames = [
  "overview",
  "usage",
  "props",
  "data",
  "state",
  "api",
  "actions",
  "references",
  "parts",
  "keyboard",
  "speech",
  "accessibility",
  "styling",
  "related",
] as const;

export type SectionName = (typeof sectionNames)[number];

const table = (head: readonly string[], rows: readonly (readonly string[])[]) =>
  rows.length === 0
    ? "None."
    : [head, head.map(() => "---"), ...rows].map((row) => `| ${row.join(" | ")} |`).join("\n");

const code = (value: string) => `\`${value}\``;

const list = (items: readonly string[]) =>
  items.length === 0 ? "None." : items.map((item) => `- ${item}`).join("\n");

const noLookProps = ({ data, state }: ComponentSpec) => {
  const others = [
    ...(Object.keys(data ?? {}).length > 0 ? [headings.data] : []),
    ...(Object.keys(state ?? {}).length > 0 ? [headings.state] : []),
  ];
  const listed = others.length > 0 ? ` What it takes is under ${others.join(" and ")}.` : "";
  return `No prop changes how it looks.${listed} The props of every part are under ${headings.api}.`;
};

const propValues = (prop: ComponentSpec["props"][string]) =>
  prop.type === "boolean" ? code("boolean") : prop.type.map(code).join(", ");

export const related = (catalog: readonly Entry[], entry: Entry) => {
  const text = [...entry.spec.useWhen, ...entry.spec.doNotUseWhen].join(" ");
  const named = catalog.filter(
    (other) => other !== entry && new RegExp(`\\b${other.spec.name}\\b`).test(text),
  );
  const naming = catalog.filter(
    (other) =>
      other !== entry &&
      !named.includes(other) &&
      new RegExp(`\\b${entry.spec.name}\\b`).test(other.spec.doNotUseWhen.join(" ")),
  );
  return [...named, ...naming];
};

const cell = (text: string) => text.replaceAll("|", "\\|");

const dataRows = (specs: Record<string, DataSpec>, parts: readonly Part[] = []) =>
  Object.entries(specs).map(([name, data]) => [
    code(name),
    parts.some((part) => part.props.some((prop) => prop.name === name && isIconType(prop)))
      ? "an icon from `@culmen/icons`, or its name"
      : code(cell(dataType(data))),
    data.required ? "yes" : "no",
    data.holds,
  ]);

const wordsOf = (key: MessageKey) => {
  const message: Message = messages[key];
  return cell(`"${typeof message === "string" ? message : message.other}"`);
};

const actionText = ([name, action]: [string, NonNullable<ComponentSpec["actions"]>[string]]) =>
  [
    `### ${name}`,
    `${action.summary}. Effect: ${action.effect}.`,
    Object.keys(action.inputs).length > 0
      ? table(["Input", "Type", "Required", "Holds"], dataRows(action.inputs))
      : "It takes no input.",
  ].join("\n\n");

const everyPart = new Set(["children", "class", "className", "ref", "style"]);

const shown = (type: string) => (type.length > 120 ? `${type.slice(0, 119)}…` : type);

const sectionNamesOf = ({ props, data, state }: ComponentSpec): Record<string, string[]> => ({
  [headings.props]: Object.keys(props),
  [headings.data]: Object.keys(data ?? {}),
  [headings.state]: Object.keys(state ?? {}).flatMap((name) => Object.values(stateProps(name))),
});

const sectionOf = (spec: ComponentSpec, name: string) =>
  Object.entries(sectionNamesOf(spec)).find(([, names]) => names.includes(name))?.[0];

const isWhole = (part: Part) => !part.name.includes(".") || part.name.endsWith(".Root");

const partText = (
  catalog: readonly Entry[],
  { id, spec }: Entry,
  part: Part,
  listed: Map<string, string>,
) => {
  const elsewhere = new Map<string, string[]>();
  const point = (place: string, name: string) => {
    elsewhere.set(place, [...(elsewhere.get(place) ?? []), name]);
    return [];
  };
  const lines = part.props.flatMap((prop) => {
    const owner = catalog.find((entry) => entry.id === declaringId(prop));
    const isOurs = prop.declared === undefined ? isWhole(part) : !owner || owner.id === id;
    const section = isOurs ? sectionOf(spec, prop.name) : undefined;
    if (section) return point(section, prop.name);
    if (everyPart.has(prop.name)) return [];
    if (owner && owner.id !== id && sectionOf(owner.spec, prop.name))
      return point(`${owner.spec.name}'s docs`, prop.name);
    const holds = describeProp(prop, spec, owner?.spec);
    const key = `${prop.name} ${holds}`;
    const first = listed.get(key);
    if (first) return point(first, prop.name);
    listed.set(key, part.name);
    const type = code(`${prop.name}${prop.required ? "" : "?"}: ${shown(prop.type)}`);
    return [`- ${type}${holds ? `: ${holds}` : ""}`];
  });
  const sections = sectionNamesOf(spec);
  const whole = Array.from(elsewhere).flatMap(([place, names]) =>
    names.length > 2 && names.length === sections[place]?.length ? [place] : [],
  );
  return [
    ...(whole.length > 0 ? [`- Everything under ${whole.join(", ")}`] : []),
    ...Array.from(elsewhere).flatMap(([place, names]) =>
      whole.includes(place) ? [] : [`- ${place}: ${names.map(code).join(", ")}`],
    ),
    ...lines,
  ];
};

const apiText = (catalog: readonly Entry[], entry: Entry, parts: readonly Part[]) => {
  const listed = new Map<string, string>();
  const texts = parts.map((part) => [part, partText(catalog, entry, part, listed)] as const);
  const bare = texts.flatMap(([part, lines]) => (lines.length === 0 ? [code(part.name)] : []));
  const closed = parts.flatMap(({ name, attributes }) => (attributes ? [] : [code(name)]));
  const open = parts.length > 1 ? "Each part also takes" : "It also takes";
  return [
    closed.length === parts.length
      ? "It takes no attributes of its element."
      : `${open} its element's attributes${closed.length > 0 ? `, but not ${closed.join(", ")}` : ""}.`,
    ...texts.flatMap(([part, lines]) =>
      lines.length === 0 ? [] : [`### ${part.name}\n\n${lines.join("\n")}`],
    ),
    ...(bare.length > 0 ? [`No props of their own: ${bare.join(", ")}.`] : []),
  ].join("\n\n");
};

const firstWithReact = "0.6";

export const sinceIn = (framework: Framework, since: string) =>
  framework === "react" && since.localeCompare(firstWithReact, "en", { numeric: true }) < 0
    ? firstWithReact
    : since;

const body = (
  catalog: readonly Entry[],
  entry: Entry,
  framework: Framework,
): Record<SectionName, string | undefined> => {
  const { id, spec, examples } = entry;
  const parts = entry.api[framework] ?? [];
  return {
    overview: [
      spec.summary,
      `${categories[spec.category].label} category, ${spec.status}, since version ${sinceIn(framework, spec.since)}.`,
      `### Use it when\n\n${list(spec.useWhen)}`,
      `### Do not use it when\n\n${list([
        ...spec.doNotUseWhen,
        ...(spec.notInside ?? []).map((outer) => `Inside ${outer}`),
      ])}`,
      ...(spec.behavior ? [`### Behavior\n\n${list(spec.behavior)}`] : []),
    ].join("\n\n"),
    usage: [
      "```tsx",
      examples[framework]?.replace(
        /^("use client";\n\n)?/,
        '$1import "@culmen/tokens/theme.css";\n',
      ) ?? "",
      "```",
      "",
      `Import the theme once in the app and give ${code("<html>")} the ${code("culmen")} class. ${code(`@culmen/${framework}/${id}`)} exports ${(spec.exports ?? [spec.name]).map(code).join(" and ")}, and its types name every part and prop. Without JavaScript, ${code(`@culmen/css/${id}.css`)} styles this markup:`,
      "",
      "```html",
      spec.markup.html,
      "```",
      ...(spec.markup.withoutScript
        ? [
            "",
            "This markup also opens and closes without a script:",
            "",
            "```html",
            spec.markup.withoutScript,
            "```",
          ]
        : []),
    ].join("\n"),
    props:
      Object.keys(spec.props).length === 0
        ? noLookProps(spec)
        : table(
            ["Prop", "Values", "Default"],
            Object.entries(spec.props).map(([name, prop]) => [
              code(name),
              propValues(prop),
              code(String(prop.default)),
            ]),
          ),
    data:
      spec.data &&
      [
        table(["Prop", "Type", "Required", "Holds"], dataRows(spec.data, parts)),
        ...(spec.needsApp
          ? ["What a person does in it reaches only the app, so the A2UI catalogue leaves it out."]
          : []),
      ].join("\n\n"),
    state: table(
      ["Prop", "Initial value", "Change callback", "Type", "Holds"],
      Object.entries(spec.state ?? {}).map(([name, state]) => {
        const props = stateProps(name);
        return [
          code(props.value),
          code(props.initial),
          code(props.change),
          code(state.type.replaceAll("|", "\\|")),
          state.holds,
        ];
      }),
    ),
    api: parts.length > 0 ? apiText(catalog, entry, parts) : undefined,
    actions: spec.actions && Object.entries(spec.actions).map(actionText).join("\n\n"),
    references:
      spec.references &&
      [
        `Pass a ${code("surface")} name, ${code("onRefer")} to let a person refer to a part, and ${code("references")} from ${code("createReferences()")} to show one.`,
        table(
          ["Kind", "Holds", "Outdated when this changes"],
          Object.entries(spec.references).map(([kind, { holds, version }]) => [
            code(kind),
            holds,
            version,
          ]),
        ),
      ].join("\n\n"),
    parts: table(
      ["Part", "Element"],
      Object.entries(spec.parts).map(([name, part]) => [code(name), code(`<${part.element}>`)]),
    ),
    keyboard: table(
      ["Key", "Action"],
      Object.entries(spec.keyboard).map(([key, action]) => [code(key), action]),
    ),
    speech:
      spec.spoken &&
      [
        "What a screen reader says without moving focus. All speech waits in one queue for the page.",
        table(
          ["When", "Says", "Priority", "From level"],
          Object.entries(spec.spoken).map(([event, { says, priority, level }]) => [
            event,
            typeof says === "string" ? wordsOf(says) : says.holds,
            code(priority),
            code(level),
          ]),
        ),
      ].join("\n\n"),
    accessibility: [
      `Role: ${code(spec.a11y.role)}.`,
      `WCAG success criteria checked: ${spec.a11y.wcag.join(", ")}.`,
    ].join("\n\n"),
    styling: [
      `Data attributes: ${spec.dataAttributes.map(code).join(", ") || "none"}.`,
      `Custom properties: ${spec.cssVars.map(code).join(", ") || "none"}.`,
    ].join("\n\n"),
    related: list(
      related(catalog, entry).map(
        (other) => `${other.spec.name} (${code(other.id)}): ${other.spec.summary}`,
      ),
    ),
  };
};

const headings: Record<SectionName, string> = {
  overview: "Overview",
  usage: "Usage",
  props: "Props",
  data: "Data",
  state: "State",
  api: "All props",
  actions: "Actions",
  references: "References",
  parts: "Parts",
  keyboard: "Keyboard",
  speech: "Speech",
  accessibility: "Accessibility",
  styling: "Styling",
  related: "Related",
};

const storyId = (title: string) =>
  title
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "");

const blockLine = (catalog: readonly Entry[], block: BlockSpec) => {
  const components = block.components.map((id) => find(catalog, id)?.spec.name ?? id);
  const path = `?path=/docs/${storyId(`Blocks/${block.name}`)}--docs`;
  return `- ${block.name}: ${block.summary} Composes ${components.join(", ")}. Storybook: ${code(path)}.`;
};

export const estimateTokens = (text: string) => Math.ceil(text.length / 4);

export const page = (
  catalog: readonly Entry[],
  entry: Entry,
  only?: readonly SectionName[],
  framework: Framework = "solid",
) => {
  const sections = body(inFramework(catalog, framework), entry, framework);
  const names = only ?? sectionNames.filter((name) => sections[name] !== undefined);
  return [
    `# ${entry.spec.name}`,
    ...names.map(
      (name) => `## ${headings[name]}\n\n${sections[name] ?? "The spec does not list these yet."}`,
    ),
  ].join("\n\n");
};

export const outline = (
  catalog: readonly Entry[],
  entry: Entry,
  framework: Framework = "solid",
) => {
  const sections = body(inFramework(catalog, framework), entry, framework);
  return {
    id: entry.id,
    name: entry.spec.name,
    summary: entry.spec.summary,
    since: sinceIn(framework, entry.spec.since),
    frameworks: Object.keys(entry.examples),
    sections: sectionNames.flatMap((name) => {
      const text = sections[name];
      return text === undefined ? [] : [{ name, tokens: estimateTokens(text) }];
    }),
  };
};

const packages: Record<Framework, string> = {
  solid:
    'Install `@culmen/solid`, `@culmen/css`, `@culmen/tokens`, `@culmen/icons` and `@culmen/core`. With Vite, also set `optimizeDeps: { exclude: ["@ui-sdk/core"] }` in its config, or overlays stop working together in development.',
  react:
    "Install `@culmen/react`, `@culmen/css`, `@culmen/tokens`, `@culmen/icons` and `@culmen/core`. It needs React 19.3 or later.",
};

const extras: Record<Framework, string> = {
  solid:
    " `ThemeProvider` and `useTheme` from `@culmen/solid/theme` switch between light and dark, and `@culmen/solid/tanstack-form` connects fields to TanStack Form.",
  react:
    " `ThemeProvider` and `useTheme` from `@culmen/react/theme` switch between light and dark, and `@culmen/core/adapters/tanstack-form` connects fields to TanStack Form.",
};

const names: Record<Framework, string> = { solid: "SolidJS 2", react: "React" };

const intro = (framework: Framework, skill: string) =>
  [
    framework === "solid" ? "# Culmen" : "# Culmen for React",
    "",
    `> Accessible, themeable ${names[framework]} components with framework-free tokens, CSS and specs, for traditional apps and for apps where people work with agents.`,
    "",
    `${packages[framework]} Import \`@culmen/tokens/theme.css\` once and the stylesheet of each component you use, give \`<html>\` the \`culmen\` class, import each icon you pass to a component from \`@culmen/icons\`, and import each component from \`@culmen/${framework}/<name>\`. To match a brand, load the CSS that \`defineTheme\` from \`@culmen/tokens/define-theme\` makes from its color. To change a single value, override its \`--culmen-*\` custom property on the \`.culmen\` root. The theme loads Mona Sans, and overriding \`--culmen-font-family-text\` and \`--culmen-font-family-heading\` replaces it.${extras[framework]} Each component's spec is importable from \`@culmen/core/specs/<name>\`.`,
    "",
    `For agents: \`npx @culmen/mcp\` runs an MCP server that searches, reads and compares components, checks a planned component tree, finds icons by meaning and lists tokens. The skill at ${skill} gives the rules for building with Culmen, including how to use space and motion. To let an agent operate the app you build, in the page or through WebMCP, read "Agents that use the page" in the README of \`@culmen/core\`.`,
  ].join("\n");

const blockList = (catalog: readonly Entry[]) =>
  [
    "## Blocks",
    "Pages composed from components, each with live samples in Storybook.",
    Object.values(blocks)
      .map((block) => blockLine(catalog, block))
      .join("\n"),
  ].join("\n\n");

export const llmsTxt = (
  catalog: readonly Entry[],
  skill = "skill/SKILL.md",
  framework: Framework = "solid",
  components = "components/",
) =>
  [
    intro(framework, skill),
    ...Object.entries(categories).flatMap(([category, { label }]) => {
      const entries = inFramework(catalog, framework).filter(
        (entry) => entry.spec.category === category,
      );
      return entries.length === 0
        ? []
        : [
            `## ${label}\n\n${entries
              .map(
                (entry) =>
                  `- [${entry.spec.name}](${components}${entry.id}.md): ${entry.spec.summary}`,
              )
              .join("\n")}`,
          ];
    }),
    ...(framework === "solid" ? [blockList(catalog)] : []),
  ].join("\n\n") + "\n";

export const llmsFullTxt = (
  catalog: readonly Entry[],
  skill = "skill/SKILL.md",
  framework: Framework = "solid",
) =>
  [
    intro(framework, skill),
    ...inFramework(catalog, framework).map((entry) => page(catalog, entry, undefined, framework)),
  ].join("\n\n") + "\n";
