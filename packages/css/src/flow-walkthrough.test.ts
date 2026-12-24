import "./flow-walkthrough.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeFlowWalkthrough } from "@culmen/conformance/flow-walkthrough";
import spec from "@culmen/core/specs/flow-walkthrough";

describeFlowWalkthrough(renderMarkup(spec), { scripted: false });
