import "./dashboard-grid.css";
import { describeDashboardGrid } from "@culmen/conformance/dashboard-grid";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/dashboard-grid";

describeDashboardGrid(renderMarkup(spec), { scripted: false });
