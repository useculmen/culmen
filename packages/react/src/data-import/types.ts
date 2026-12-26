import type { SpecProps } from "@culmen/core";
import type { Operator } from "@culmen/core/engines/bridge";
import type { ImportField, ImportOptions } from "@culmen/core/engines/import";
import type spec from "@culmen/core/specs/data-import";
import type { ComponentPropsWithRef } from "react";
import type { HeadingLevel } from "../heading/types.ts";

type DataImportSpecProps = SpecProps<typeof spec>;

export interface DataImportProps<F extends readonly ImportField[] = readonly ImportField[]>
  extends
    DataImportSpecProps,
    ImportOptions<F>,
    Omit<
      ComponentPropsWithRef<"section">,
      keyof DataImportSpecProps | keyof ImportOptions | "children"
    > {
  operator?: Operator | undefined;
  actionNoun?: string | undefined;
  headingLevel?: HeadingLevel | undefined;
}
