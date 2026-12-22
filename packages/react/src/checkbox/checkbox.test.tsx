import "@culmen/css/checkbox.css";
import { describeCheckbox } from "@culmen/conformance/checkbox";
import { mount } from "../story-support/mount.tsx";
import { Checkbox } from "./checkbox.tsx";

describeCheckbox(({ class: className, ...props }, container) =>
  mount(<Checkbox {...props} className={className} />, container),
);
