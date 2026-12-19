import "./visually-hidden.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeVisuallyHidden } from "@culmen/conformance/visually-hidden";
import spec from "@culmen/core/specs/visually-hidden";

describeVisuallyHidden(renderMarkup(spec));
