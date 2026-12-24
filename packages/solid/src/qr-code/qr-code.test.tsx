import "@culmen/css/qr-code.css";
import { describeQrCode, qrCodeFixture } from "@culmen/conformance/qr-code";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { QrCode } from "./qr-code.tsx";

describeQrCode((props, container) => {
  const dispose = render(() => <QrCode {...qrCodeFixture} {...props} />, container);
  flush();
  return dispose;
});
