import "./button.css";
import "./icon.css";
import "./icon-button.css";
import "./resource-timeline.css";
import "./toggle.css";
import "./toggle-group.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeResourceTimeline } from "@culmen/conformance/resource-timeline";
import spec from "@culmen/core/specs/resource-timeline";

describeResourceTimeline(renderMarkup(spec), { scripted: false });
