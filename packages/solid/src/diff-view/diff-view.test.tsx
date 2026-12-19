import "@culmen/css/diff-view.css";
import { describeDiffView, diffViewFixture } from "@culmen/conformance/diff-view";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { DiffView } from "./diff-view.tsx";

describeDiffView((props, container) => {
  const dispose = render(() => <DiffView patch={diffViewFixture} {...props} />, container);
  flush();
  return dispose;
});
