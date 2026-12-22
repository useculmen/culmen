import "@culmen/css/field.css";
import "@culmen/css/time-field.css";
import { describeTimeField } from "@culmen/conformance/time-field";
import { mount } from "../story-support/mount.tsx";
import { TimeField } from "./time-field.tsx";

describeTimeField(({ class: className, ...props }, container) =>
  mount(<TimeField {...props} className={className} />, container),
);
