import "@culmen/css/field.css";
import "@culmen/css/select.css";
import { describeSelect, selectItems } from "@culmen/conformance/select";
import { mount } from "../story-support/mount.tsx";
import { Select } from "./select.tsx";

describeSelect(({ class: className, ...props }, container) =>
  mount(<Select<boolean> items={selectItems} {...props} className={className} />, container),
);
