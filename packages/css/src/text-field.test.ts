import "./field.css";
import "./text-field.css";
import { describeTextField } from "@culmen/conformance/text-field";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/text-field";

describeTextField(renderMarkup(spec), { scripted: false });
