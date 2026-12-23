import "./signature-pad.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeSignaturePad } from "@culmen/conformance/signature-pad";
import spec from "@culmen/core/specs/signature-pad";

describeSignaturePad(renderMarkup(spec), { scripted: false });
