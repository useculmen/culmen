import "@culmen/css/whiteboard.css";
import { launchBoard } from "@culmen/conformance/samples/whiteboard";
import { describeWhiteboard } from "@culmen/conformance/whiteboard";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Whiteboard } from "./whiteboard.tsx";

describeWhiteboard(
  ({ class: className, ...props }, container) =>
    mount(
      <Whiteboard
        aria-label="Release retrospective"
        defaultBoard={launchBoard}
        {...props}
        className={className}
      />,
      container,
    ),
  {
    renderGiven: (first, container) =>
      mountWith(first, (board) => <Whiteboard board={board} />, container),
  },
);
