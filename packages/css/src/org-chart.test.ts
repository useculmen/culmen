import "./org-chart.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeOrgChart } from "@culmen/conformance/org-chart";
import spec from "@culmen/core/specs/org-chart";

describeOrgChart(renderMarkup(spec), { scripted: false });
