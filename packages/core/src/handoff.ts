import {
  loadingIcon,
  pendingIcon,
  rejectionIcon,
  successIcon,
  type IconDrawing,
} from "@culmen/icons";

export const handoffStatuses = ["waiting", "running", "done", "denied"] as const;

export type HandoffStatus = (typeof handoffStatuses)[number];

export const handoffIcons = {
  waiting: pendingIcon,
  running: loadingIcon,
  done: successIcon,
  denied: rejectionIcon,
} as const satisfies Record<HandoffStatus, IconDrawing>;
