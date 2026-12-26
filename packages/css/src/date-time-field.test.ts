import "./date-time-field.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeDateTimeField } from "@culmen/conformance/date-time-field";
import spec from "@culmen/core/specs/date-time-field";

describeDateTimeField(renderMarkup(spec), { scripted: false });
