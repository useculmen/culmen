import "./segmented-control.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeSegmentedControl } from "@culmen/conformance/segmented-control";
import spec from "@culmen/core/specs/segmented-control";

describeSegmentedControl(renderMarkup(spec), { scripted: false });
