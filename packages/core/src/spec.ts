import type { SpeechLevel, SpeechPriority } from "./announce.ts";
import type { ActionSpec, DataSpec } from "./contract.ts";
import type { MessageKey } from "./messages.ts";
import type { ReferenceKind } from "./reference.ts";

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
  withoutScript?: string;
  slots: Record<string, string>;
  attributes: Record<string, MarkupAttribute | readonly MarkupAttribute[]>;
  forward?: string;
}

export interface StateSpec {
  type: string;
  holds: string;
  view?: true;
}

export interface SpokenSpec {
  says: MessageKey | { holds: string };
  priority: SpeechPriority;
  level: SpeechLevel;
}

export interface ReferenceSpec {
  holds: string;
  version: string;
}

export interface ComponentSpec {
  name: string;
  category: Category;
  status: Status;
  since: `${number}.${number}`;
  summary: string;
  behavior?: readonly string[];
  exports?: readonly [string, ...string[]];
  parts: Record<string, { element: keyof HTMLElementTagNameMap | keyof SVGElementTagNameMap }>;
  props: Record<string, PropSpec>;
  data?: Record<string, DataSpec>;
  needsApp?: true;
  state?: Record<string, StateSpec>;
  actions?: Record<string, ActionSpec>;
  other?: Record<string, string>;
  spoken?: Record<string, SpokenSpec>;
  references?: Partial<Record<Exclude<ReferenceKind, "surface">, ReferenceSpec>>;
  markup: Markup;
  dataAttributes: readonly `data-${string}`[];
  cssVars: readonly `--culmen-${string}`[];
  keyboard: Record<string, string>;
  a11y: { role: string; wcag: readonly string[] };
  searchWords?: readonly string[];
  useWhen: readonly string[];
  doNotUseWhen: readonly string[];
  notInside?: readonly string[];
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
