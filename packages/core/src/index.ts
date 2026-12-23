import type { ActionSpec, DataSpec } from "./contract.ts";

export const categories = {
  foundations: {
    label: "Foundations",
    group: "Foundations",
    test: "Has no behavior of its own and other components build on it",
  },
  actions: { label: "Actions", group: "Components", test: "Does something when pressed" },
  forms: { label: "Forms", group: "Components", test: "Collects a value and works inside Field" },
  navigation: {
    label: "Navigation",
    group: "Components",
    test: "Moves the person between views or places",
  },
  overlays: { label: "Overlays", group: "Components", test: "Renders above the page" },
  "data-display": {
    label: "Data display",
    group: "Components",
    test: "Presents content the person reads or scans",
  },
  feedback: { label: "Feedback", group: "Components", test: "Reports status, progress or absence" },
  layout: { label: "Layout", group: "Components", test: "Arranges regions of a page" },
  conversation: {
    label: "Conversation",
    group: "Components",
    test: "Shows or writes the messages of a chat, between people, agents or both",
  },
  agents: {
    label: "Agents",
    group: "Components",
    test: "Follows, answers or steers an agent's work, or shows what it made",
  },
} as const satisfies Record<string, { label: string; group: string; test: string }>;

export type Category = keyof typeof categories;

export const storyTitle = (spec: { name: string; category: Category }) => {
  const { group, label } = categories[spec.category];
  return `${group === label ? group : `${group}/${label}`}/${spec.name}`;
};

export type Status = "draft" | "beta" | "stable";

export type PropSpec =
  | { type: readonly [string, ...string[]]; default: string }
  | { type: "boolean"; default: boolean };

export type MarkupAttribute = string | { readonly on: string; readonly name: string };

export interface Markup {
  html: string;
  slots: Record<string, string>;
  attributes: Record<string, MarkupAttribute | readonly MarkupAttribute[]>;
  forward?: string;
}

export interface StateSpec {
  type: string;
  holds: string;
}

export interface ComponentSpec {
  name: string;
  category: Category;
  status: Status;
  summary: string;
  behavior?: readonly string[];
  exports?: readonly [string, ...string[]];
  parts: Record<string, { element: keyof HTMLElementTagNameMap | keyof SVGElementTagNameMap }>;
  props: Record<string, PropSpec>;
  data?: Record<string, DataSpec>;
  needsApp?: true;
  state?: Record<string, StateSpec>;
  actions?: Record<string, ActionSpec>;
  markup: Markup;
  dataAttributes: readonly `data-${string}`[];
  cssVars: readonly `--culmen-${string}`[];
  keyboard: Record<string, string>;
  a11y: { role: string; wcag: readonly string[] };
  useWhen: readonly string[];
  doNotUseWhen: readonly string[];
}

export const defineSpec = <const T extends ComponentSpec>(spec: T): T => spec;

export type SpecProps<S extends ComponentSpec> = {
  [K in keyof S["props"]]?: S["props"][K] extends { type: readonly (infer V)[] } ? V : boolean;
};

export const stateProps = (name: string) => {
  const suffix = name[0]!.toUpperCase() + name.slice(1);
  return { value: name, initial: `default${suffix}`, change: `on${suffix}Change` };
};

export const propCases = <S extends ComponentSpec>(spec: S) =>
  Object.entries(spec.props).flatMap(([name, prop]) =>
    prop.type === "boolean"
      ? [{ [name]: true } as SpecProps<S>]
      : prop.type.map((value) => ({ [name]: value }) as SpecProps<S>),
  );

export const specArgTypes = (spec: ComponentSpec) =>
  Object.fromEntries(
    Object.entries(spec.props).map(([name, prop]) => [
      name,
      {
        name,
        table: { defaultValue: { summary: String(prop.default) } },
        ...(prop.type === "boolean"
          ? { control: { type: "boolean" as const } }
          : { control: { type: "select" as const }, options: prop.type }),
      },
    ]),
  );
export * from "./change.ts";
export * from "./contract.ts";
export * from "./messages.ts";
export * from "./messages/all.ts";
export * from "./translate.ts";
export * from "./theme.ts";
export * from "./loading.ts";
export * from "./tool-call.ts";
export * from "./reasoning.ts";
export * from "./scroll-follow.ts";
export type * from "./message-parts.ts";
export * from "./plan.ts";
export * from "./question.ts";
export * from "./agent-progress.ts";
export * from "./request-inbox.ts";
export * from "./artifact-panel.ts";
export * from "./scroll-places.ts";
export * from "./run-timeline.ts";
export * from "./live-view.ts";
export * from "./voice-input.ts";
export * from "./memory-panel.ts";
export * from "./permission-rules.ts";
export * from "./handoff.ts";
export * from "./run-tree.ts";
export * from "./usage-budget.ts";
export * from "./alert.ts";
export * from "./toast.ts";
export * from "./ansi.ts";
export * from "./diff.ts";
export * from "./diff-words.ts";
export * from "./diff-sections.ts";
export * from "./diff-changes.ts";
export * from "./file-changes.ts";
export * from "./sources.ts";
export * from "./prompt.ts";
export * from "./completion.ts";
export * from "./attachments.ts";
export * from "./models.ts";
export * from "./reactions.ts";
export * from "./responses.ts";
export * from "./typing.ts";
export * from "./highlight.ts";
export * from "./lines.ts";
export * from "./keep-equal.ts";
export * from "./passages.ts";
export * from "./matches.ts";
export * from "./annotations.ts";
export * from "./plan-review.ts";
export * from "./choices.ts";
export * from "./tags.ts";
export * from "./signature.ts";
export * from "./message-feed.ts";
export * from "./blocks/index.ts";
