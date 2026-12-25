import type { ChecklistStatus } from "@culmen/core";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface ChecklistTask {
  id: string;
  label: ReactNode;
  description?: ReactNode;
  status: ChecklistStatus;
  optional?: boolean | undefined;
  disabled?: boolean | undefined;
}

export interface ChecklistProps extends Omit<
  ComponentPropsWithRef<"section">,
  "title" | "children"
> {
  title: ReactNode;
  description?: ReactNode;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  tasks: readonly ChecklistTask[];
  children?: ((task: ChecklistTask) => ReactNode) | undefined;
  onClose?: (() => void) | undefined;
  closeLabel?: string | undefined;
}
