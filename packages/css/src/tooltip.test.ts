import "./button.css";
import "./tooltip.css";
import { describeTooltip, renderTooltipMarkup } from "@culmen/conformance/tooltip";

describeTooltip(renderTooltipMarkup, { scripted: false });
