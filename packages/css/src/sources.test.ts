import "./sources.css";
import { describeSources, withoutSources } from "@culmen/conformance/sources";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/sources";

describeSources((props, container) => renderMarkup(spec)(withoutSources(props), container), {
  sourcesFromProps: false,
});
