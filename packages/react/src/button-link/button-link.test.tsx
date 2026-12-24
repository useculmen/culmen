import "@culmen/css/button-link.css";
import { describeButtonLink } from "@culmen/conformance/button-link";
import { mount } from "../story-support/mount.tsx";
import { ButtonLink } from "./button-link.tsx";

describeButtonLink(({ class: className, ...props }, container) =>
  mount(<ButtonLink {...props} className={className} />, container),
);
