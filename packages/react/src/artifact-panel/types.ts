import type { ArtifactRow, ArtifactShown, ChangeDetails, ChangeOrigin } from "@culmen/core";
import type { IconSource } from "@culmen/icons";
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { MenuFocus } from "../lazy-menu.ts";

export type ArtifactPanelChangeReason =
  | "item-press"
  | "item-removed"
  | "artifact-change"
  | "previous-press"
  | "next-press"
  | "newest-press"
  | "version-added"
  | "close-press";

export type ArtifactPanelChange = ChangeDetails<ArtifactPanelChangeReason>;

export interface ArtifactAction {
  value: string;
  label: string;
  icon?: IconSource | undefined;
  disabled?: boolean | undefined;
}

export interface ArtifactPanelProps extends Omit<
  ComponentPropsWithRef<"section">,
  "children" | "defaultValue" | "onChange"
> {
  items: readonly ArtifactRow[];
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string | null, details: ArtifactPanelChange) => void) | undefined;
  version?: number | null | undefined;
  defaultVersion?: number | null | undefined;
  onVersionChange?: ((version: number | null, details: ArtifactPanelChange) => void) | undefined;
  view?: string | null | undefined;
  defaultView?: string | null | undefined;
  onViewChange?: ((view: string | null, details: ArtifactPanelChange) => void) | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, details: ArtifactPanelChange) => void) | undefined;
  actions?: readonly ArtifactAction[] | undefined;
  onAction?: ((action: string, shown: ArtifactShown) => void) | undefined;
  empty?: ReactNode;
  children?: ReactNode | ((shown: ArtifactShown) => ReactNode);
}

export interface PanelMenuItem {
  value: string;
  label: string;
  description?: string | undefined;
  disabled?: boolean | undefined;
}

export interface PanelMenuProps {
  anchor: HTMLElement;
  focus: MenuFocus | null;
  onClose: () => void;
  label: string;
  items: readonly PanelMenuItem[];
  value?: string | null | undefined;
  onPick: (value: string, origin: ChangeOrigin) => void;
}
