import "./plan.css";
import { describePlan, withoutSteps } from "@culmen/conformance/plan";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/plan";

describePlan((props, container) => renderMarkup(spec)(withoutSteps(props), container), {
  stepsFromProps: false,
});
