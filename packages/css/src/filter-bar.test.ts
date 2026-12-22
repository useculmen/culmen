import "./filter-bar.css";
import { describeFilterBar } from "@culmen/conformance/filter-bar";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/filter-bar";

describeFilterBar(renderMarkup(spec), { scripted: false });
