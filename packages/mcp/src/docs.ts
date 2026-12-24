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
import { find, type Entry } from "./catalog.ts";

export const sectionNames = [
  "overview",
  "usage",
  "props",
  "data",
  "state",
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

const dataRows = (specs: Record<string, DataSpec>) =>
  Object.entries(specs).map(([name, data]) => [
    code(name),
    code(cell(dataType(data))),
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
    table(["Input", "Type", "Required", "Holds"], dataRows(action.inputs)),
  ].join("\n\n");

const body = (
  catalog: readonly Entry[],
  { id, spec, example }: Entry,
): Record<SectionName, string | undefined> => ({
  overview: [
    spec.summary,
    `${categories[spec.category].label} category, ${spec.status}.`,
    `### Use it when\n\n${list(spec.useWhen)}`,
    `### Do not use it when\n\n${list(spec.doNotUseWhen)}`,
    ...(spec.behavior ? [`### Behavior\n\n${list(spec.behavior)}`] : []),
  ].join("\n\n"),
  usage: [
    "```tsx",
    'import "@culmen/tokens/theme.css";',
    example,
    "```",
    "",
    `Import the theme once in the app and give ${code("<html>")} the ${code("culmen")} class. ${code(`@culmen/solid/${id}`)} exports ${(spec.exports ?? [spec.name]).map(code).join(" and ")}, and its types name every part and prop. Without JavaScript, ${code(`@culmen/css/${id}.css`)} styles this markup:`,
    "",
    "```html",
    spec.markup.html,
    "```",
  ].join("\n"),
  props: table(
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
      table(["Prop", "Type", "Required", "Holds"], dataRows(spec.data)),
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
    related(catalog, { id, spec, example }).map(
      (other) => `${other.spec.name} (${code(other.id)}): ${other.spec.summary}`,
    ),
  ),
});

const headings: Record<SectionName, string> = {
  overview: "Overview",
  usage: "Usage",
  props: "Props",
  data: "Data",
  state: "State",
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

export const page = (catalog: readonly Entry[], entry: Entry, only?: readonly SectionName[]) => {
  const sections = body(catalog, entry);
  const names = only ?? sectionNames.filter((name) => sections[name] !== undefined);
  return [
    `# ${entry.spec.name}`,
    ...names.map(
      (name) => `## ${headings[name]}\n\n${sections[name] ?? "The spec does not list these yet."}`,
    ),
  ].join("\n\n");
};

export const outline = (catalog: readonly Entry[], entry: Entry) => {
  const sections = body(catalog, entry);
  return {
    id: entry.id,
    name: entry.spec.name,
    summary: entry.spec.summary,
    sections: sectionNames.flatMap((name) => {
      const text = sections[name];
      return text === undefined ? [] : [{ name, tokens: estimateTokens(text) }];
    }),
  };
};

const intro = (skill: string) =>
  [
    "# Culmen",
    "",
    "> Accessible, themeable SolidJS 2 components with framework-free tokens, CSS and specs, for traditional apps and for apps where people work with agents.",
    "",
    "Install `@culmen/solid`, `@culmen/css`, `@culmen/tokens`, `@culmen/icons` and `@culmen/core`. Import `@culmen/tokens/theme.css` once and the stylesheet of each component you use, give `<html>` the `culmen` class, import each icon you pass to a component from `@culmen/icons`, and import each component from `@culmen/solid/<name>`. Theme by overriding `--culmen-*` custom properties on the `.culmen` root. The theme loads Mona Sans, and overriding `--culmen-font-family-text` and `--culmen-font-family-heading` replaces it. `ThemeProvider` and `useTheme` from `@culmen/solid/theme` switch between light and dark, and `@culmen/solid/tanstack-form` connects fields to TanStack Form. Each component's spec is importable from `@culmen/core/specs/<name>`.",
    "",
    `For agents: \`npx @culmen/mcp\` runs an MCP server that searches, reads and compares components, checks a planned component tree, finds icons by meaning and lists tokens. The skill at ${skill} gives the rules for building with Culmen, including how to use space and motion.`,
  ].join("\n");

export const llmsTxt = (catalog: readonly Entry[], skill = "skill/SKILL.md") =>
  [
    intro(skill),
    ...Object.entries(categories).flatMap(([category, { label }]) => {
      const entries = catalog.filter((entry) => entry.spec.category === category);
      return entries.length === 0
        ? []
        : [
            `## ${label}\n\n${entries
              .map(
                (entry) =>
                  `- [${entry.spec.name}](components/${entry.id}.md): ${entry.spec.summary}`,
              )
              .join("\n")}`,
          ];
    }),
    [
      "## Blocks",
      "Pages composed from components, each with live samples in Storybook.",
      Object.values(blocks)
        .map((block) => blockLine(catalog, block))
        .join("\n"),
    ].join("\n\n"),
  ].join("\n\n") + "\n";

export const llmsFullTxt = (catalog: readonly Entry[]) =>
  [intro("skill/SKILL.md"), ...catalog.map((entry) => page(catalog, entry))].join("\n\n") + "\n";
