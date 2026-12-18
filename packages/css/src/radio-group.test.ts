import "./radio-group.css";
import { describeRadioGroup } from "@culmen/conformance/radio-group";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/radio-group";

describeRadioGroup(renderMarkup(spec), { scripted: false });
