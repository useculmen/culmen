import type { TaskData } from "@culmen/conformance/samples/whiteboard";
import { Badge } from "../badge/badge.tsx";
import type { WhiteboardCustom } from "../whiteboard/whiteboard.tsx";

const statusVariants = { "To do": "neutral", Doing: "accent", Done: "success" } as const;

export function TaskCard(props: { item: WhiteboardCustom<TaskData> }) {
  const status = () => props.item.data?.status ?? "To do";
  return (
    <div
      style={{
        display: "grid",
        "align-content": "space-between",
        padding: "var(--culmen-space-3)",
        border: "1px solid var(--culmen-color-border-control)",
        "border-radius": "var(--culmen-radius-control)",
        background: "var(--culmen-color-bg-surface)",
      }}
    >
      <strong>{props.item.text}</strong>
      <span style={{ display: "flex", gap: "var(--culmen-space-2)", "align-items": "center" }}>
        <Badge variant={statusVariants[status()]}>{status()}</Badge>
        {props.item.data?.owner}
      </span>
    </div>
  );
}
