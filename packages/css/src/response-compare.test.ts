import "./response-compare.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeResponseCompare } from "@culmen/conformance/response-compare";
import spec from "@culmen/core/specs/response-compare";

describeResponseCompare(renderMarkup(spec));
