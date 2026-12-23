import "./live-view.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeLiveView } from "@culmen/conformance/live-view";
import spec from "@culmen/core/specs/live-view";

describeLiveView(renderMarkup(spec), { scripted: false });
