import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/prose";

type ProseSpecProps = SpecProps<typeof spec>;

export interface ProseProps
  extends ProseSpecProps, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof ProseSpecProps> {}

export function Prose(props: ProseProps) {
  const merged = merge({ size: "md" } as const, props);
  const rest = omit(merged, "size", "class");
  return <div {...rest} class={["culmen-prose", merged.class]} data-size={merged.size} />;
}
