import { omit } from "solid-js";
import type { JSX } from "@solidjs/web";

export interface ShimmerProps extends JSX.HTMLAttributes<HTMLSpanElement> {}

export function Shimmer(props: ShimmerProps) {
  const rest = omit(props, "class");
  return <span {...rest} class={["culmen-shimmer", props.class]} />;
}
