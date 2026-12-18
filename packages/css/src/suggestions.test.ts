import "./button.css";
import "./suggestions.css";
import { describeSuggestions } from "@culmen/conformance/suggestions";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/suggestions";

describeSuggestions((props, container) => renderMarkup(spec)(props, container), {
  scripted: false,
});
