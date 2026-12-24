import { createRemotePage as createPage } from "@culmen/conformance/samples/remote-page";
import { screenNodes, type ScreenNode } from "@culmen/core";
import type { JSX } from "@solidjs/web";
import { createSignal, For, onCleanup } from "solid-js";

export function createRemotePage() {
  const page = createPage();
  const [view, setView] = createSignal(page.view());
  const unfollow = page.subscribe(() => setView(page.view()));
  onCleanup(() => {
    unfollow();
    page.run(false);
  });
  return {
    tree: () => view().tree,
    focused: () => view().focused,
    run: page.run,
    send: page.send,
  };
}

const fields = ["textbox", "combobox"];

const frame = (node: ScreenNode): JSX.CSSProperties => ({
  position: "absolute",
  "inset-block-start": `${node.box!.y * 100}%`,
  "inset-inline-start": `${node.box!.x * 100}%`,
  "inline-size": `${node.box!.width * 100}%`,
  "block-size": `${node.box!.height * 100}%`,
  "box-sizing": "border-box",
  display: "flex",
  "align-items": "center",
  "justify-content": node.role === "button" ? "center" : "start",
  "padding-inline": [...fields, "button"].includes(node.role) ? "0.4em" : "0",
  border: [...fields, "button", "checkbox"].includes(node.role)
    ? "1px solid var(--culmen-color-border-control)"
    : "0",
  "border-radius": "0.3em",
  "font-weight": ["heading", "columnheader", "button"].includes(node.role) ? "600" : "400",
  "white-space": "nowrap",
});

const drawn = (nodes: readonly ScreenNode[]) => screenNodes(nodes).filter(({ box: at }) => at);

const Drawn = (own: { nodes: readonly ScreenNode[] }) => (
  <For each={drawn(own.nodes)} keyed={(node) => node.id}>
    {(node) => (
      <>
        <div style={frame(node())}>
          {fields.includes(node().role)
            ? node().value
            : node().role === "checkbox"
              ? node().checked && "✓"
              : node().name}
        </div>
        {[...fields, "checkbox"].includes(node().role) && (
          <div
            style={{
              ...frame({
                ...node(),
                role: "text",
                box:
                  node().role === "checkbox"
                    ? { ...node().box!, x: node().box!.x + 0.07, width: 0.4 }
                    : { ...node().box!, y: node().box!.y - 0.07, height: 0.06 },
              }),
            }}
          >
            {node().name}
          </div>
        )}
      </>
    )}
  </For>
);

export function RemotePicture(props: { tree: readonly ScreenNode[] }) {
  const isOpen = () => props.tree.some(({ role }) => role === "dialog");
  return (
    <div
      style={{
        position: "relative",
        "block-size": "100%",
        overflow: "hidden",
        direction: "ltr",
        "container-type": "size",
      }}
    >
      <div style={{ "font-size": "max(0.5rem, 2.4cqw)" }}>
        <Drawn nodes={props.tree.filter(({ role }) => role !== "dialog")} />
        {isOpen() && (
          <div
            style={{
              position: "absolute",
              inset: "28% 26%",
              background: "var(--culmen-color-bg-surface)",
              border: "1px solid var(--culmen-color-border-control)",
              "border-radius": "0.5em",
              padding: "0.6em",
              "font-weight": "600",
            }}
          >
            Place this order?
          </div>
        )}
        <Drawn nodes={props.tree.filter(({ role }) => role === "dialog")} />
      </div>
    </div>
  );
}
