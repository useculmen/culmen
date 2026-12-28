import "./code-field.css";
import { describeCodeField } from "@culmen/conformance/code-field";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/code-field";

describeCodeField(renderMarkup(spec), { scripted: false });
