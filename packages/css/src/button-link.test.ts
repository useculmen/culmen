import "./button-link.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeButtonLink } from "@culmen/conformance/button-link";
import spec from "@culmen/core/specs/button-link";

describeButtonLink(renderMarkup(spec), { scripted: false });
