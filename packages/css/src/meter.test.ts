import "./meter.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeMeter } from "@culmen/conformance/meter";
import spec from "@culmen/core/specs/meter";

describeMeter(({ value: _value, ...props }, container) => renderMarkup(spec)(props, container), {
  scripted: false,
});
