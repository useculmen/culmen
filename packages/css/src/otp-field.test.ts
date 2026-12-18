import "./field.css";
import "./otp-field.css";
import { describeOtpField } from "@culmen/conformance/otp-field";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/otp-field";

describeOtpField(renderMarkup(spec), { scripted: false });
