export const stepLooks = {
  waiting: { label: "Not started", badge: "neutral", tone: "neutral" },
  running: { label: "Running", badge: "accent", tone: "neutral" },
  done: { label: "Done", badge: "success", tone: "success" },
  failed: { label: "Failed", badge: "danger", tone: "danger" },
  canceled: { label: "Stopped", badge: "neutral", tone: "neutral" },
  skipped: { label: "Skipped", badge: "neutral", tone: "neutral" },
} as const;
