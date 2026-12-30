import type { SpecProps } from "@culmen/core";
import type { Operator } from "@culmen/core/engines/bridge";
import type { Field, FormControlsOf, FormOptions, FormPlace } from "@culmen/core/engines/form";
import type { SharedPeople } from "@culmen/core/engines/together";
import type spec from "@culmen/core/specs/form";
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { ButtonProps } from "../button/types.ts";
import type { HeadingLevel } from "../heading/types.ts";

export type { FormControl, FormControlItem, FormPlace } from "@culmen/core/engines/form";

type FormSpecProps = SpecProps<typeof spec>;

export type FormControls<F extends readonly Field[] = readonly Field[]> = FormControlsOf<
  F,
  ReactNode
>;

interface FormBaseProps<F extends readonly Field[]>
  extends
    FormSpecProps,
    FormOptions<F>,
    Omit<
      ComponentPropsWithRef<"form">,
      keyof FormSpecProps | keyof FormOptions | "children" | "onSubmit" | "title"
    > {
  controls?: FormControls<F> | undefined;
  summary?: boolean;
  headingLevel?: HeadingLevel;
  submitLabel?: string | undefined;
  operator?: Operator | undefined;
  actionNoun?: string | undefined;
  people?: SharedPeople<FormPlace> | undefined;
}

export interface FormRootProps<
  F extends readonly Field[] = readonly Field[],
> extends FormBaseProps<F> {
  children: ReactNode;
}

export interface FormProps<F extends readonly Field[] = readonly Field[]> extends FormBaseProps<F> {
  title?: string | undefined;
  description?: string | undefined;
}

export interface FormFieldsProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  names?: readonly string[];
}

export type FormPartProps = Omit<ComponentPropsWithRef<"div">, "children">;

export type FormActionsProps = ComponentPropsWithRef<"div">;

export interface FormButtonProps extends Omit<ButtonProps, "children" | "type"> {
  children?: ReactNode;
}

export type FormStatusProps = Omit<ComponentPropsWithRef<"span">, "children">;
