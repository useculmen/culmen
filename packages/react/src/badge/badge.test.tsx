import "@culmen/css/badge.css";
import { describeBadge } from "@culmen/conformance/badge";
import { mount } from "../story-support/mount.tsx";
import { Badge } from "./badge.tsx";

describeBadge(({ class: className, ...props }, container) =>
  mount(<Badge {...props} className={className} />, container),
);
