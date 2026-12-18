import "./field.css";
import "./combobox.css";
import { describeCombobox } from "@culmen/conformance/combobox";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/combobox";

describeCombobox(renderMarkup(spec), { scripted: false });
