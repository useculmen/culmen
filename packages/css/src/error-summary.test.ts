import "./error-summary.css";
import { describeErrorSummary } from "@culmen/conformance/error-summary";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/error-summary";

describeErrorSummary(renderMarkup(spec));
