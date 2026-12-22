import "./agent-presence.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeAgentPresence } from "@culmen/conformance/agent-presence";
import spec from "@culmen/core/specs/agent-presence";

describeAgentPresence(renderMarkup(spec));
