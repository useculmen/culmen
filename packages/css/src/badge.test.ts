import "./badge.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeBadge } from "@culmen/conformance/badge";
import spec from "@culmen/core/specs/badge";

describeBadge(renderMarkup(spec));
