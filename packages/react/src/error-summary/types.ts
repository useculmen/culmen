import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/error-summary";
import type { ComponentPropsWithRef } from "react";

type ErrorSummarySpecProps = SpecProps<typeof spec>;

export interface ErrorSummaryError {
  message: string;
  field?: string;
}

export interface ErrorSummaryProps
  extends
    ErrorSummarySpecProps,
    Omit<
      ComponentPropsWithRef<"div">,
      keyof ErrorSummarySpecProps | "children" | "title" | "autoFocus"
    > {
  title?: string;
  errors: readonly ErrorSummaryError[];
  autoFocus?: boolean;
}
