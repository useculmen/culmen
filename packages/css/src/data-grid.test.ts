import "./data-grid.css";
import { describeDataGrid, renderDataGridMarkup } from "@culmen/conformance/data-grid";

describeDataGrid(renderDataGridMarkup, { scripted: false });
