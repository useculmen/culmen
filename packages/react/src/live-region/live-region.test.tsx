import "@culmen/css/live-region.css";
import { describeLiveRegion } from "@culmen/conformance/live-region";
import { mount } from "../story-support/mount.tsx";
import { LiveRegion } from "./live-region.tsx";

describeLiveRegion(({ class: className, ...props }, container) =>
  mount(<LiveRegion {...props} className={className} />, container),
);
