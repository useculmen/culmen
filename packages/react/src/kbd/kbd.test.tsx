import "@culmen/css/kbd.css";
import { describeKbd } from "@culmen/conformance/kbd";
import { mount } from "../story-support/mount.tsx";
import { Kbd } from "./index.ts";

describeKbd(({ class: className, ...props }, container) =>
  mount(<Kbd {...props} className={className} />, container),
);
