import "./grid.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeGrid } from "@culmen/conformance/grid";
import spec from "@culmen/core/specs/grid";

describeGrid(renderMarkup(spec));
