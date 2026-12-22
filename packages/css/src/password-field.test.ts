import "./field.css";
import "./password-field.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describePasswordField } from "@culmen/conformance/password-field";
import spec from "@culmen/core/specs/password-field";

describePasswordField(renderMarkup(spec), { scripted: false });
