import "./link.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeLink } from "@culmen/conformance/link";
import spec from "@culmen/core/specs/link";

describeLink(renderMarkup(spec));
