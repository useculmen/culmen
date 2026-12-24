import "./qr-code.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeQrCode } from "@culmen/conformance/qr-code";
import spec from "@culmen/core/specs/qr-code";

describeQrCode(renderMarkup(spec), { scripted: false });
