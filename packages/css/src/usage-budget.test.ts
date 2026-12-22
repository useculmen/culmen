import "./usage-budget.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeUsageBudget } from "@culmen/conformance/usage-budget";
import spec from "@culmen/core/specs/usage-budget";

describeUsageBudget(
  (props, container) =>
    renderMarkup(spec)(props.class === undefined ? {} : { class: props.class }, container),
  { scripted: false },
);
