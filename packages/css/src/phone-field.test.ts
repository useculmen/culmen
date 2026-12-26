import "./phone-field.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describePhoneField } from "@culmen/conformance/phone-field";
import spec from "@culmen/core/specs/phone-field";

describePhoneField(renderMarkup(spec));
