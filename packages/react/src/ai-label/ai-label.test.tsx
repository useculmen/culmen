import "@culmen/css/ai-label.css";
import { describeAiLabel } from "@culmen/conformance/ai-label";
import { mount } from "../story-support/mount.tsx";
import { AiLabel } from "./ai-label.tsx";

describeAiLabel(({ class: className, ...props }, container) =>
  mount(<AiLabel {...props} className={className} />, container),
);
