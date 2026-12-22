import "./pivot-table.css";
import { describePivotTable, renderPivotTableMarkup } from "@culmen/conformance/pivot-table";

describePivotTable(renderPivotTableMarkup, { scripted: false });
