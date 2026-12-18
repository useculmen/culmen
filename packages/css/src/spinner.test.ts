import "./spinner.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeSpinner } from "@culmen/conformance/spinner";
import spec from "@culmen/core/specs/spinner";

describeSpinner(renderMarkup(spec));
