import "@culmen/css/button.css";
import "@culmen/css/suggestions.css";
import { describeSuggestions, suggestionsFixture } from "@culmen/conformance/suggestions";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Suggestions } from "./suggestions.tsx";

describeSuggestions((props, container) => {
  const dispose = render(
    () => <Suggestions items={suggestionsFixture} onSelect={() => {}} {...props} />,
    container,
  );
  flush();
  return dispose;
});
