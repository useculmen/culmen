import "./sankey.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeSankey } from "@culmen/conformance/sankey";
import spec from "@culmen/core/specs/sankey";

describeSankey(renderMarkup(spec), { scripted: false });
