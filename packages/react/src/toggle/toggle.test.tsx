import "@culmen/css/toggle.css";
import { describeToggle } from "@culmen/conformance/toggle";
import { mount } from "../story-support/mount.tsx";
import { Toggle } from "./toggle.tsx";

describeToggle(({ class: className, ...props }, container) =>
  mount(<Toggle {...props} className={className} />, container),
);
