import "@culmen/css/switch.css";
import { describeSwitch } from "@culmen/conformance/switch";
import { mount } from "../story-support/mount.tsx";
import { Switch } from "./switch.tsx";

describeSwitch(({ class: className, ...props }, container) =>
  mount(<Switch {...props} className={className} />, container),
);
