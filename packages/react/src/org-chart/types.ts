import type { ChangeDetails, OrgPerson, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/org-chart";
import type { ComponentProps, ReactNode } from "react";

export type { OrgPerson } from "@culmen/core";

type OrgChartSpecProps = SpecProps<typeof spec>;

export interface OrgChartProps<T extends OrgPerson = OrgPerson>
  extends
    OrgChartSpecProps,
    Omit<ComponentProps<"div">, keyof OrgChartSpecProps | "children" | "defaultValue"> {
  people: readonly T[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: ((value: string | null, details: ChangeDetails) => void) | undefined;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: ((expanded: string[], details: ChangeDetails) => void) | undefined;
  renderPerson?: ((person: T) => ReactNode) | undefined;
}
