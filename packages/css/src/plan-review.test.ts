import "./plan-review.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describePlanReview } from "@culmen/conformance/plan-review";
import spec from "@culmen/core/specs/plan-review";

describePlanReview(renderMarkup(spec), { scripted: false });
