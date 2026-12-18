import "./field.css";
import "./text-area.css";
import { describeTextArea } from "@culmen/conformance/text-area";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/text-area";

describeTextArea(renderMarkup(spec), { scripted: false });
