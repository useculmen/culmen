import { screenNodes, type ScreenNode } from "@culmen/core";
import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createRemotePage } from "@culmen/conformance/samples/remote-page";

export function useRemotePage() {
  const [page] = useState(createRemotePage);
  const view = useSyncExternalStore(page.subscribe, page.view, page.view);
  useEffect(() => () => page.run(false), [page]);
  return { ...view, send: page.send, run: page.run };
}

const fields = ["textbox", "combobox"];

const frame = (node: ScreenNode): CSSProperties => ({
  position: "absolute",
  insetBlockStart: `${node.box!.y * 100}%`,
  insetInlineStart: `${node.box!.x * 100}%`,
  inlineSize: `${node.box!.width * 100}%`,
  blockSize: `${node.box!.height * 100}%`,
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  justifyContent: node.role === "button" ? "center" : "start",
  paddingInline: [...fields, "button"].includes(node.role) ? "0.4em" : "0",
  border: [...fields, "button", "checkbox"].includes(node.role)
    ? "1px solid var(--culmen-color-border-control)"
    : "0",
  borderRadius: "0.3em",
  fontWeight: ["heading", "columnheader", "button"].includes(node.role) ? "600" : "400",
  whiteSpace: "nowrap",
});

const labelOf = ({ role, name = "", ...node }: ScreenNode): ScreenNode => ({
  ...node,
  id: `${node.id}-name`,
  role: "text",
  name,
  box:
    role === "checkbox"
      ? { ...node.box!, x: node.box!.x + 0.07, width: 0.4 }
      : { ...node.box!, y: node.box!.y - 0.07, height: 0.06 },
});

const textOf = ({ role, name, value, checked }: ScreenNode) => {
  if (fields.includes(role)) return value;
  return role === "checkbox" ? checked && "✓" : name;
};

function Drawn({ nodes }: { nodes: readonly ScreenNode[] }) {
  return screenNodes(nodes)
    .filter(({ box }) => box)
    .flatMap((node) =>
      [...fields, "checkbox"].includes(node.role) ? [node, labelOf(node)] : [node],
    )
    .map((node) => (
      <div key={node.id} style={frame(node)}>
        {textOf(node)}
      </div>
    ));
}

export function RemotePicture({ tree }: { tree: readonly ScreenNode[] }) {
  const dialogs = tree.filter(({ role }) => role === "dialog");
  return (
    <div
      style={{
        position: "relative",
        blockSize: "100%",
        overflow: "hidden",
        direction: "ltr",
        containerType: "size",
      }}
    >
      <div style={{ fontSize: "max(0.5rem, 2.4cqw)" }}>
        <Drawn nodes={tree.filter(({ role }) => role !== "dialog")} />
        {dialogs.length > 0 && (
          <div
            style={{
              position: "absolute",
              inset: "28% 26%",
              background: "var(--culmen-color-bg-surface)",
              border: "1px solid var(--culmen-color-border-control)",
              borderRadius: "0.5em",
              padding: "0.6em",
              fontWeight: "600",
            }}
          >
            Place this order?
          </div>
        )}
        <Drawn nodes={dialogs} />
      </div>
    </div>
  );
}
