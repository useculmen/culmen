import type { JSX } from "@solidjs/web";
import type { Field, FormControlsOf } from "@culmen/core/engines/form";

export type { FormControl, FormControlItem } from "@culmen/core/engines/form";

export type FormControls<F extends readonly Field[] = readonly Field[]> = FormControlsOf<
  F,
  JSX.Element
>;
