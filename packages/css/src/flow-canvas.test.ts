import "./flow-canvas.css";
import { describeFlowCanvas } from "@culmen/conformance/flow-canvas";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/flow-canvas";

describeFlowCanvas(renderMarkup(spec), { scripted: false });
