import "./table.css";
import "./checkbox.css";
import "./pagination.css";
import "./data-table.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeDataTable } from "@culmen/conformance/data-table";
import spec from "@culmen/core/specs/data-table";

describeDataTable(renderMarkup(spec), { scripted: false });
