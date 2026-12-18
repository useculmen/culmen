import "./field.css";
import { describeField } from "@culmen/conformance/field";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/field";

describeField(renderMarkup(spec));
