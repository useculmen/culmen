import "./highlight.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeHighlight } from "@culmen/conformance/highlight";
import spec from "@culmen/core/specs/highlight";

describeHighlight(renderMarkup(spec), { scripted: false });
