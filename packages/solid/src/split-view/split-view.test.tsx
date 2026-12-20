import "@culmen/css/split-view.css";
import { describeSplitView, splitViewFixture } from "@culmen/conformance/split-view";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { SplitView } from "./split-view.tsx";

describeSplitView((props, container) => {
  const dispose = render(
    () => (
      <SplitView.Root {...props}>
        <SplitView.List>{splitViewFixture.list}</SplitView.List>
        <SplitView.Detail>{splitViewFixture.detail}</SplitView.Detail>
      </SplitView.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
