import type { ChangeDetails, HandoffStatus } from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export type HandoffChangeReason = "take-over-press" | "give-back-press" | "decline-press";

export type HandoffChangeDetails = ChangeDetails<HandoffChangeReason> & { note?: string };

export interface HandoffProps extends Omit<
  ComponentPropsWithRef<"section">,
  "title" | "children" | "onChange"
> {
  title: string;
  from: string;
  to?: string | undefined;
  description?: string | undefined;
  note?: string | undefined;
  status?: HandoffStatus | undefined;
  defaultStatus?: HandoffStatus | undefined;
  onStatusChange?: ((status: HandoffStatus, details: HandoffChangeDetails) => void) | undefined;
}
