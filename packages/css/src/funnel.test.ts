import "./funnel.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeFunnel } from "@culmen/conformance/funnel";
import spec from "@culmen/core/specs/funnel";

describeFunnel(renderMarkup(spec));
