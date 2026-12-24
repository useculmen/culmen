import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/suggestions";
import type { ComponentPropsWithRef } from "react";

type SuggestionsSpecProps = SpecProps<typeof spec>;

export type SuggestionsLayout = NonNullable<SuggestionsSpecProps["layout"]>;

export interface SuggestionsProps
  extends
    SuggestionsSpecProps,
    Omit<ComponentPropsWithRef<"div">, keyof SuggestionsSpecProps | "onSelect" | "children"> {
  "aria-label": string;
  items: readonly string[];
  onSelect: (suggestion: string) => void;
}
