import "@culmen/css/stack.css";
import { describeStack } from "@culmen/conformance/stack";
import { mount } from "../story-support/mount.tsx";
import { Stack } from "./stack.tsx";

describeStack(({ class: className, ...props }, container) =>
  mount(<Stack {...props} className={className} />, container),
);
