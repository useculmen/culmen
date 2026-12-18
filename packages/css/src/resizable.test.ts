import "./resizable.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeResizable } from "@culmen/conformance/resizable";
import spec from "@culmen/core/specs/resizable";

describeResizable(renderMarkup(spec), { scripted: false });
