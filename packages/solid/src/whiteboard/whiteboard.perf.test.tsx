import "@culmen/css/whiteboard.css";
import { describeWhiteboardSpeed } from "@culmen/conformance/whiteboard-speed";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Whiteboard } from "./whiteboard.tsx";

describeWhiteboardSpeed((props, container) => {
  const dispose = render(() => <Whiteboard aria-label="Notes" {...props} />, container);
  flush();
  return dispose;
});
