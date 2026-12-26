import "@culmen/css/whiteboard.css";
import { describeWhiteboardSpeed } from "@culmen/conformance/whiteboard-speed";
import { mountWith } from "../story-support/mount.tsx";
import { Whiteboard } from "./whiteboard.tsx";

describeWhiteboardSpeed((first, container) =>
  mountWith(first, (props) => <Whiteboard aria-label="Notes" {...props} />, container),
);
