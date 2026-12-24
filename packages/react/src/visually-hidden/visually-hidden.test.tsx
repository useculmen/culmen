import "@culmen/css/visually-hidden.css";
import { describeVisuallyHidden } from "@culmen/conformance/visually-hidden";
import { mount } from "../story-support/mount.tsx";
import { VisuallyHidden } from "./index.ts";

describeVisuallyHidden(({ class: className, ...props }, container) =>
  mount(<VisuallyHidden {...props} className={className} />, container),
);
