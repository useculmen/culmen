import "./text.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeText } from "@culmen/conformance/text";
import spec from "@culmen/core/specs/text";

describeText(renderMarkup(spec));
