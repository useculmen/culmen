export type Tier = "foundation" | "core" | "application" | "ai" | "agentic";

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
  tier: Tier;
  status: Status;
  summary: string;
  parts: Record<string, { element: keyof HTMLElementTagNameMap | keyof SVGElementTagNameMap }>;
  props: Record<string, PropSpec>;
  state?: Record<string, StateSpec>;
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
export * from "./messages.ts";
export * from "./theme.ts";
export * from "./tool-call.ts";
export * from "./reasoning.ts";
export * from "./scroll-follow.ts";
export type * from "./message-parts.ts";
export * from "./plan.ts";
export * from "./agent-progress.ts";
export * from "./ansi.ts";
export * from "./diff.ts";
export * from "./file-changes.ts";
export * from "./sources.ts";
export * from "./prompt.ts";
export * from "./highlight.ts";
export * from "./conversation-window.ts";
