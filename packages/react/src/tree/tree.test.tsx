import "@culmen/css/tree.css";
import { describeTree, treeFixture } from "@culmen/conformance/tree";
import { mount } from "../story-support/mount.tsx";
import { Tree } from "./index.ts";

describeTree(({ class: className, ...props }, container) =>
  mount(
    <Tree.Root
      aria-label="Files"
      items={treeFixture}
      defaultExpanded={["src"]}
      defaultValue={props.mode === "none" ? null : "index"}
      {...props}
      className={className}
    />,
    container,
  ),
);
