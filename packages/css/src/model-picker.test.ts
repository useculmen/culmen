import "./model-picker.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeModelPicker } from "@culmen/conformance/model-picker";
import spec from "@culmen/core/specs/model-picker";

describeModelPicker(renderMarkup(spec), { scripted: false });
