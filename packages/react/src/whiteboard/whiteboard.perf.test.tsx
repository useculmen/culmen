import "@culmen/css/whiteboard.css";
import { describeWhiteboardSpeed } from "@culmen/conformance/whiteboard-speed";
import { mount } from "../story-support/mount.tsx";
import { Whiteboard } from "./whiteboard.tsx";

describeWhiteboardSpeed((props, container) =>
  mount(<Whiteboard aria-label="Notes" {...props} />, container),
);
