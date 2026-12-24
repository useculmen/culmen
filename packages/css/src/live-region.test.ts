import "./live-region.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeLiveRegion } from "@culmen/conformance/live-region";
import spec from "@culmen/core/specs/live-region";

describeLiveRegion(renderMarkup(spec), { scripted: false });
