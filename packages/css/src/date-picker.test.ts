import "./button.css";
import "./field.css";
import "./date-picker.css";
import { describeDatePicker } from "@culmen/conformance/date-picker";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/date-picker";

describeDatePicker(renderMarkup(spec), { scripted: false });
