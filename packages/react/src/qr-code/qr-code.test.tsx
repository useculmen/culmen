import "@culmen/css/qr-code.css";
import { describeQrCode, qrCodeFixture } from "@culmen/conformance/qr-code";
import { mount } from "../story-support/mount.tsx";
import { QrCode } from "./qr-code.tsx";

describeQrCode(({ class: className, ...props }, container) =>
  mount(<QrCode {...qrCodeFixture} {...props} className={className} />, container),
);
