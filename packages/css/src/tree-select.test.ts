import "./tree-select.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeTreeSelect } from "@culmen/conformance/tree-select";
import spec from "@culmen/core/specs/tree-select";

describeTreeSelect(renderMarkup(spec), { scripted: false });
