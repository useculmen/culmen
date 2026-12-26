import "@culmen/css/whiteboard.css";
import { launchBoard } from "@culmen/conformance/samples/whiteboard";
import { describeWhiteboard, type WhiteboardContract } from "@culmen/conformance/whiteboard";
import { checkIcon } from "@culmen/icons";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { TaskCard } from "../story-support/task-card.tsx";
import { Whiteboard } from "./whiteboard.tsx";

const drawn = (kinds: WhiteboardContract["kinds"] = []) =>
  kinds.map((kind) => ({ ...kind, icon: checkIcon, component: TaskCard }));

describeWhiteboard(
  ({ kinds, ...props }, container) => {
    const dispose = render(
      () => (
        <Whiteboard
          aria-label="Release retrospective"
          defaultBoard={launchBoard}
          kinds={drawn(kinds)}
          {...props}
        />
      ),
      container,
    );
    flush();
    return dispose;
  },
  {
    renderGiven: (first, container, { kinds, ...props } = {}) => {
      const [board, setBoard] = createSignal(first);
      const [resolve, setResolve] = createSignal(() => props.resolveImage);
      const dispose = render(
        () => (
          <Whiteboard {...props} resolveImage={resolve()!} kinds={drawn(kinds)} board={board()} />
        ),
        container,
      );
      flush();
      return {
        set: (next, resolveImage = props.resolveImage) => {
          setBoard(next);
          setResolve(() => resolveImage);
          flush();
        },
        dispose,
      };
    },
  },
);
