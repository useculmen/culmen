import "./field.css";
import "./select.css";
import { describeSelect } from "@culmen/conformance/select";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/select";

describeSelect(renderMarkup(spec), { scripted: false });
