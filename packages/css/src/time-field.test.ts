import "./field.css";
import "./time-field.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeTimeField } from "@culmen/conformance/time-field";
import spec from "@culmen/core/specs/time-field";

describeTimeField(
  ({ locale: _locale, ...props }, container) => renderMarkup(spec)(props, container),
  {
    scripted: false,
  },
);
