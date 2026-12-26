import "@culmen/css/whiteboard.css";
import { launchBoard } from "@culmen/conformance/samples/whiteboard";
import { describeWhiteboard, type WhiteboardContract } from "@culmen/conformance/whiteboard";
import { checkIcon } from "@culmen/icons";
import { mount, mountWith } from "../story-support/mount.tsx";
import { TaskCard } from "../story-support/task-card.tsx";
import { Whiteboard } from "./whiteboard.tsx";

const drawn = (kinds: WhiteboardContract["kinds"] = []) =>
  kinds.map((kind) => ({ ...kind, icon: checkIcon, component: TaskCard }));

describeWhiteboard(
  ({ class: className, kinds, ...props }, container) =>
    mount(
      <Whiteboard
        aria-label="Release retrospective"
        defaultBoard={launchBoard}
        kinds={drawn(kinds)}
        {...props}
        className={className}
      />,
      container,
    ),
  {
    renderGiven: (first, container, { class: className, kinds, ...props } = {}) => {
      const { set, dispose } = mountWith(
        { resolveImage: props.resolveImage, board: first },
        (given) => <Whiteboard {...props} {...given} className={className} kinds={drawn(kinds)} />,
        container,
      );
      return {
        set: (board, resolveImage = props.resolveImage) => set({ board, resolveImage }),
        dispose,
      };
    },
  },
);
