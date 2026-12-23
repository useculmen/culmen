import "@culmen/css/field.css";
import "@culmen/css/input-group.css";
import { describeInputGroup } from "@culmen/conformance/input-group";
import { mount } from "../story-support/mount.tsx";
import { InputGroup } from "./input-group.tsx";

describeInputGroup(({ class: className, ...props }, container) =>
  mount(<InputGroup {...props} className={className} />, container),
);
