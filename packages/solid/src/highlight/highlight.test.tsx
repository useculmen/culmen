import "@culmen/css/highlight.css";
import { describeHighlight, highlightFixture } from "@culmen/conformance/highlight";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Highlight } from "./highlight.tsx";

describeHighlight((props, container) => {
  const dispose = render(() => <Highlight {...highlightFixture} {...props} />, container);
  flush();
  return dispose;
});
