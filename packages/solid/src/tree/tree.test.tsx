import "@culmen/css/tree.css";
import { describeTree, treeFixture } from "@culmen/conformance/tree";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Tree } from "./tree.tsx";

describeTree((props, container) => {
  const dispose = render(
    () => (
      <Tree.Root
        aria-label="Files"
        items={treeFixture}
        defaultExpanded={["src"]}
        defaultValue={props.mode === "none" ? null : "index"}
        {...props}
      />
    ),
    container,
  );
  flush();
  return dispose;
});
