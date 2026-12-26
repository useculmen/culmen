import "./treemap.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeTreemap } from "@culmen/conformance/treemap";
import spec from "@culmen/core/specs/treemap";

describeTreemap(renderMarkup(spec), { scripted: false });
