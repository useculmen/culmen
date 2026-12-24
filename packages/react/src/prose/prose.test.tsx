import "@culmen/css/prose.css";
import { describeProse } from "@culmen/conformance/prose";
import { mount } from "../story-support/mount.tsx";
import { Prose } from "./prose.tsx";

describeProse(({ class: className, ...props }, container) =>
  mount(<Prose {...props} className={className} />, container),
);
