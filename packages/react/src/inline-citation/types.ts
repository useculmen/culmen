import type { Source } from "@culmen/core";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface InlineCitationProps extends Omit<ComponentPropsWithRef<"a">, "href" | "children"> {
  href: `#${string}`;
  "aria-label": string;
  children: ReactNode;
  source?: Source | undefined;
}
