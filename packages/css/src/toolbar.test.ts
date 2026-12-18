import "./button.css";
import "./toolbar.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeToolbar } from "@culmen/conformance/toolbar";
import spec from "@culmen/core/specs/toolbar";

describeToolbar(renderMarkup(spec), { scripted: false });
