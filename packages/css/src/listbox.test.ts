import "./listbox.css";
import { describeListbox } from "@culmen/conformance/listbox";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/listbox";

describeListbox(renderMarkup(spec), { scripted: false });
