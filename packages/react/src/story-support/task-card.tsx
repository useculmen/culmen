import type { TaskData } from "@culmen/conformance/samples/whiteboard";
import { Badge } from "../badge/badge.tsx";
import type { WhiteboardCustom } from "../whiteboard/types.ts";

const statusVariants = { "To do": "neutral", Doing: "accent", Done: "success" } as const;

export function TaskCard({ item }: { item: WhiteboardCustom<TaskData> }) {
  const status = item.data?.status ?? "To do";
  return (
    <div
      style={{
        display: "grid",
        alignContent: "space-between",
        padding: "var(--culmen-space-3)",
        border: "1px solid var(--culmen-color-border-control)",
        borderRadius: "var(--culmen-radius-control)",
        background: "var(--culmen-color-bg-surface)",
      }}
    >
      <strong>{item.text}</strong>
      <span style={{ display: "flex", gap: "var(--culmen-space-2)", alignItems: "center" }}>
        <Badge variant={statusVariants[status]}>{status}</Badge>
        {item.data?.owner}
      </span>
    </div>
  );
}
