export type Tier = "foundation" | "core" | "application" | "ai" | "agentic";

export type Status = "draft" | "beta" | "stable";

export type PropSpec =
  | { type: readonly [string, ...string[]]; default: string }
  | { type: "boolean"; default: boolean }
  | { type: "string"; required: true };

export interface ComponentSpec {
  name: string;
  tier: Tier;
  status: Status;
  summary: string;
  parts: Record<string, { element: keyof HTMLElementTagNameMap }>;
  props: Record<string, PropSpec>;
  dataAttributes: readonly `data-${string}`[];
  cssVars: readonly `--culmen-${string}`[];
  keyboard: Record<string, string>;
  a11y: { role: string; wcag: readonly string[] };
  useWhen: readonly string[];
  doNotUseWhen: readonly string[];
}

export const defineSpec = <const T extends ComponentSpec>(spec: T): T => spec;
