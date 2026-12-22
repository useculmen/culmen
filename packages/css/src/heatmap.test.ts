import "./heatmap.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeHeatmap } from "@culmen/conformance/heatmap";
import spec from "@culmen/core/specs/heatmap";

describeHeatmap(renderMarkup(spec));
