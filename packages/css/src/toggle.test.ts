import "./toggle.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeToggle } from "@culmen/conformance/toggle";
import spec from "@culmen/core/specs/toggle";

describeToggle(renderMarkup(spec), { scripted: false });
