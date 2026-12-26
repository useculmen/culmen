import "@culmen/css/whiteboard.css";
import { describeWhiteboardSpeed } from "@culmen/conformance/whiteboard-speed";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { Whiteboard } from "./whiteboard.tsx";

describeWhiteboardSpeed((first, container) => {
  const [props, setProps] = createSignal(first);
  const dispose = render(() => <Whiteboard aria-label="Notes" {...props()} />, container);
  flush();
  return {
    set: (next) => {
      setProps(next);
      flush();
    },
    dispose,
  };
});
