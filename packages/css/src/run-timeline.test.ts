import "./run-timeline.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeRunTimeline } from "@culmen/conformance/run-timeline";
import spec from "@culmen/core/specs/run-timeline";

describeRunTimeline(renderMarkup(spec), { scripted: false });
