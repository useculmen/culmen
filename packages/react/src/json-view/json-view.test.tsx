import "@culmen/css/json-view.css";
import { describeJsonView } from "@culmen/conformance/json-view";
import { mount } from "../story-support/mount.tsx";
import { JsonView } from "./json-view.tsx";

describeJsonView(({ class: className, ...props }, container) =>
  mount(<JsonView {...props} className={className} />, container),
);
