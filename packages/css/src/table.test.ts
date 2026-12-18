import "./table.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeTable } from "@culmen/conformance/table";
import spec from "@culmen/core/specs/table";

describeTable(renderMarkup(spec));
