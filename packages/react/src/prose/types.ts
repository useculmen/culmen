import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/prose";
import type { ComponentPropsWithRef } from "react";

type ProseSpecProps = SpecProps<typeof spec>;

export interface ProseProps
  extends ProseSpecProps, Omit<ComponentPropsWithRef<"div">, keyof ProseSpecProps> {}
