import "./repeat-field.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeRepeatField } from "@culmen/conformance/repeat-field";
import spec from "@culmen/core/specs/repeat-field";

describeRepeatField(renderMarkup(spec), { scripted: false });
