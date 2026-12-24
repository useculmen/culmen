import "@culmen/css/text.css";
import { describeText } from "@culmen/conformance/text";
import { mount } from "../story-support/mount.tsx";
import { Text } from "./text.tsx";

describeText(({ class: className, ...props }, container) =>
  mount(<Text {...props} className={className} />, container),
);
