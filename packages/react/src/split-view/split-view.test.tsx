import "@culmen/css/split-view.css";
import { describeSplitView, splitViewFixture } from "@culmen/conformance/split-view";
import { mount } from "../story-support/mount.tsx";
import { SplitView } from "./index.ts";

describeSplitView(({ class: className, ...props }, container) =>
  mount(
    <SplitView.Root {...props} className={className}>
      <SplitView.List>{splitViewFixture.list}</SplitView.List>
      <SplitView.Detail>{splitViewFixture.detail}</SplitView.Detail>
    </SplitView.Root>,
    container,
  ),
);
