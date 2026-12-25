import "@culmen/css/whiteboard.css";
import { launchBoard } from "@culmen/conformance/samples/whiteboard";
import { describeWhiteboard } from "@culmen/conformance/whiteboard";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { Whiteboard } from "./whiteboard.tsx";

describeWhiteboard(
  (props, container) => {
    const dispose = render(
      () => <Whiteboard aria-label="Release retrospective" defaultBoard={launchBoard} {...props} />,
      container,
    );
    flush();
    return dispose;
  },
  {
    renderGiven: (first, container) => {
      const [board, setBoard] = createSignal(first);
      const dispose = render(() => <Whiteboard board={board()} />, container);
      flush();
      return { set: setBoard, dispose };
    },
  },
);
