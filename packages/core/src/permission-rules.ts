import { pendingIcon, rejectionIcon, successIcon, type IconDrawing } from "@culmen/icons";

export const permissionDecisions = ["allow", "ask", "deny"] as const;

export type PermissionDecision = (typeof permissionDecisions)[number];

export interface PermissionRule {
  id: string;
  title: string;
  description?: string;
  decision: PermissionDecision;
  setBy?: string;
}

export const permissionIcons = {
  allow: successIcon,
  ask: pendingIcon,
  deny: rejectionIcon,
} as const satisfies Record<PermissionDecision, IconDrawing>;
