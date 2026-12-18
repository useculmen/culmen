import "./checkbox.css";
import { describeCheckbox } from "@culmen/conformance/checkbox";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/checkbox";

describeCheckbox(renderMarkup(spec), { scripted: false });
