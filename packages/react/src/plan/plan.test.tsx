import "@culmen/css/plan.css";
import { describePlan } from "@culmen/conformance/plan";
import { mount } from "../story-support/mount.tsx";
import { Plan } from "./plan.tsx";

describePlan(({ class: className, ...props }, container) =>
  mount(<Plan {...props} className={className} />, container),
);
