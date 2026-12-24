import "@culmen/css/container.css";
import { describeContainer } from "@culmen/conformance/container";
import { mount } from "../story-support/mount.tsx";
import { Container } from "./index.ts";

describeContainer(({ class: className, ...props }, container) =>
  mount(<Container {...props} className={className} />, container),
);
