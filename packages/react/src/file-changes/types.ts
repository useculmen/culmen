import type { FileChange } from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export interface FileChangesProps extends Omit<
  ComponentPropsWithRef<"section">,
  "children" | "title" | "onSelect"
> {
  files: readonly FileChange[];
  title?: string | undefined;
  onSelect?: ((file: FileChange) => void) | undefined;
}
