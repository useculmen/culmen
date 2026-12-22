import "@culmen/css/field.css";
import "@culmen/css/number-field.css";
import { describeNumberField } from "@culmen/conformance/number-field";
import { mount } from "../story-support/mount.tsx";
import { NumberField } from "./number-field.tsx";

describeNumberField(({ class: className, ...props }, container) =>
  mount(<NumberField {...props} className={className} />, container),
);
