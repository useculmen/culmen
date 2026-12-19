import "./tree.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeTree } from "@culmen/conformance/tree";
import spec from "@culmen/core/specs/tree";

describeTree(renderMarkup(spec), { scripted: false });
