import "./field.css";
import "./number-field.css";
import { describeNumberField } from "@culmen/conformance/number-field";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/number-field";

describeNumberField(renderMarkup(spec), { scripted: false });
