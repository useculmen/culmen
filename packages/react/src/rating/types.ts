import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/rating";
import type { HTMLAttributes, Ref } from "react";
import type { FieldText } from "../field/types.ts";

type RatingSpecProps = SpecProps<typeof spec>;

export type RatingSize = NonNullable<RatingSpecProps["size"]>;

export interface RatingProps
  extends
    RatingSpecProps,
    FieldText,
    Omit<HTMLAttributes<HTMLElement>, keyof RatingSpecProps | "children" | "defaultValue"> {
  ref?: Ref<HTMLElement>;
  max?: number;
  readOnly?: boolean;
  name?: string;
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null, details: ChangeDetails) => void;
}
