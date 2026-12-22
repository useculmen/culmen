import "./segmented-bar.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeSegmentedBar } from "@culmen/conformance/segmented-bar";
import spec from "@culmen/core/specs/segmented-bar";

describeSegmentedBar(renderMarkup(spec));
