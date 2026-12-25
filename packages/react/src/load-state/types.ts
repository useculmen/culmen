import type { ComponentPropsWithRef, ReactNode } from "react";
import type { LoadStatus } from "@culmen/core";
import type { EmptyProps } from "../empty/types.ts";

export interface LoadStateProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  status: LoadStatus;
  empty: boolean;
  filtered?: boolean | undefined;
  label: string;
  emptyState?: ReactNode;
  placeholder?: ReactNode;
  onRetry?: (() => void) | undefined;
  onClear?: (() => void) | undefined;
  loadedAt?: Date | undefined;
  headingLevel?: NonNullable<EmptyProps["headingLevel"]>;
  children: ReactNode;
}
