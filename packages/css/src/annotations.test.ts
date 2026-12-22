import "./annotations.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeAnnotations } from "@culmen/conformance/annotations";
import spec from "@culmen/core/specs/annotations";

describeAnnotations(renderMarkup(spec), { scripted: false });
