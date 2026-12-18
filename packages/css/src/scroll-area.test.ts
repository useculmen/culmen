import "./scroll-area.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeScrollArea } from "@culmen/conformance/scroll-area";
import spec from "@culmen/core/specs/scroll-area";

describeScrollArea(renderMarkup(spec), { scripted: false });
