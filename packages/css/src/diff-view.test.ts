import "./diff-view.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeDiffView } from "@culmen/conformance/diff-view";
import spec from "@culmen/core/specs/diff-view";

describeDiffView(renderMarkup(spec));
