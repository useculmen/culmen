import "./skeleton.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeSkeleton } from "@culmen/conformance/skeleton";
import spec from "@culmen/core/specs/skeleton";

describeSkeleton(renderMarkup(spec));
