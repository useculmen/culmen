import "./shimmer.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeShimmer } from "@culmen/conformance/shimmer";
import spec from "@culmen/core/specs/shimmer";

describeShimmer(renderMarkup(spec));
