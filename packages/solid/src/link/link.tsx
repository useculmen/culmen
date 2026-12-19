import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/link";

type LinkSpecProps = SpecProps<typeof spec>;

export interface LinkProps
  extends LinkSpecProps, Omit<JSX.AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkSpecProps> {
  href: string;
}

export function Link(props: LinkProps) {
  const merged = merge({ tone: "accent", underline: "always" } as const, props);
  const rest = omit(merged, "tone", "underline", "class");
  return (
    <a
      {...rest}
      class={["culmen-link", merged.class]}
      data-tone={merged.tone}
      data-underline={merged.underline}
    />
  );
}
