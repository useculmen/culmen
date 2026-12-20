import "./split-view.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeSplitView } from "@culmen/conformance/split-view";
import spec from "@culmen/core/specs/split-view";

describeSplitView(renderMarkup(spec));
