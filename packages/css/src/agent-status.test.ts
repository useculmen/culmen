import "./agent-status.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeAgentStatus } from "@culmen/conformance/agent-status";
import spec from "@culmen/core/specs/agent-status";

describeAgentStatus(renderMarkup(spec));
