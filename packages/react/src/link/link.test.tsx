import "@culmen/css/link.css";
import { describeLink } from "@culmen/conformance/link";
import { mount } from "../story-support/mount.tsx";
import { Link } from "./link.tsx";

describeLink(({ class: className, ...props }, container) =>
  mount(<Link {...props} className={className} />, container),
);
