import "@culmen/css/action-group.css";
import { actionGroupFixture, describeActionGroup } from "@culmen/conformance/action-group";
import { mount } from "../story-support/mount.tsx";
import { ActionGroup } from "./index.ts";

describeActionGroup(({ class: className, ...props }, container) =>
  mount(<ActionGroup actions={actionGroupFixture} {...props} className={className} />, container),
);
