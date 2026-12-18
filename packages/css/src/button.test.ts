import "./button.css";
import { describeButton } from "@culmen/conformance/button";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/button";

describeButton(renderMarkup(spec), { scripted: false });
