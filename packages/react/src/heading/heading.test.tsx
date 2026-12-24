import "@culmen/css/heading.css";
import { describeHeading } from "@culmen/conformance/heading";
import { mount } from "../story-support/mount.tsx";
import { Heading } from "./index.ts";

describeHeading(({ class: className, ...props }, container) =>
  mount(<Heading {...props} className={className} />, container),
);
