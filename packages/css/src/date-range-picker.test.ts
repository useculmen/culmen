import "./button.css";
import "./field.css";
import "./date-range-picker.css";
import { describeDateRangePicker } from "@culmen/conformance/date-range-picker";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/date-range-picker";

describeDateRangePicker(renderMarkup(spec), { scripted: false });
