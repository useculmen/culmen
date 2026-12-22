import "./run-tree.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeRunTree } from "@culmen/conformance/run-tree";
import spec from "@culmen/core/specs/run-tree";

describeRunTree(renderMarkup(spec), { scripted: false });
