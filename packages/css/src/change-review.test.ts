import "./change-review.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeChangeReview } from "@culmen/conformance/change-review";
import spec from "@culmen/core/specs/change-review";

describeChangeReview(renderMarkup(spec));
