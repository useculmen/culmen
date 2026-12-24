import type { Source, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/sources";
import type { ComponentPropsWithRef } from "react";
import type { DisclosureProps } from "../disclosure.ts";

type SourcesSpecProps = SpecProps<typeof spec>;

export interface SourcesProps
  extends
    Omit<SourcesSpecProps, "open">,
    DisclosureProps,
    Omit<
      ComponentPropsWithRef<"details">,
      keyof SourcesSpecProps | keyof DisclosureProps | "children"
    > {
  sources: readonly Source[];
  summary?: string | undefined;
}
