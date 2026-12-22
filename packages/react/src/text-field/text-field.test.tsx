import "@culmen/css/field.css";
import "@culmen/css/text-field.css";
import { describeTextField } from "@culmen/conformance/text-field";
import { mount } from "../story-support/mount.tsx";
import { TextField } from "./text-field.tsx";

describeTextField(({ class: className, ...props }, container) =>
  mount(<TextField {...props} className={className} />, container),
);
