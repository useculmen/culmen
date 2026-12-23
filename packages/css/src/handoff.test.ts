import "./handoff.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeHandoff } from "@culmen/conformance/handoff";
import spec from "@culmen/core/specs/handoff";

describeHandoff(renderMarkup(spec), { scripted: false });
