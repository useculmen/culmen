import "./color-picker.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeColorPicker } from "@culmen/conformance/color-picker";
import spec from "@culmen/core/specs/color-picker";

describeColorPicker(renderMarkup(spec), { scripted: false });
