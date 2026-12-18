import "./accordion.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeAccordion } from "@culmen/conformance/accordion";
import spec from "@culmen/core/specs/accordion";

describeAccordion(renderMarkup(spec), { scripted: false });
