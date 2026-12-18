import "@culmen/css/field.css";
import "@culmen/css/otp-field.css";
import { describeOtpField } from "@culmen/conformance/otp-field";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { OtpField } from "./otp-field.tsx";

describeOtpField((props, container) => {
  const dispose = render(() => <OtpField {...props} />, container);
  flush();
  return dispose;
});
