import "./period-picker.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describePeriodPicker } from "@culmen/conformance/period-picker";
import spec from "@culmen/core/specs/period-picker";

describePeriodPicker(renderMarkup(spec), { scripted: false });
