import "@culmen/css/agent-status.css";
import { describeAgentStatus } from "@culmen/conformance/agent-status";
import { mount } from "../story-support/mount.tsx";
import { AgentStatus } from "./agent-status.tsx";

describeAgentStatus(({ class: className, ...props }, container) =>
  mount(<AgentStatus {...props} className={className} />, container),
);
