import "./heading.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeHeading } from "@culmen/conformance/heading";
import spec from "@culmen/core/specs/heading";

describeHeading(renderMarkup(spec), { levels: false });
