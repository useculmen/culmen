import type { FormField, FormValues, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/request-form";
import type { ComponentPropsWithRef } from "react";

type RequestFormSpecProps = SpecProps<typeof spec>;

export interface RequestFormProps
  extends
    RequestFormSpecProps,
    Omit<
      ComponentPropsWithRef<"form">,
      keyof RequestFormSpecProps | "children" | "onSubmit" | "title"
    > {
  title: string;
  fields: readonly FormField[];
  description?: string | undefined;
  submitLabel?: string | undefined;
  skipLabel?: string | undefined;
  onAnswer?: ((values: FormValues) => void) | undefined;
  onSkip?: (() => void) | undefined;
}
