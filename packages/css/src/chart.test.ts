import "./chart.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeChart } from "@culmen/conformance/chart";
import spec from "@culmen/core/specs/chart";

describeChart(renderMarkup(spec), { scripted: false });
