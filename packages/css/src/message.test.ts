import "./message.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeMessage } from "@culmen/conformance/message";
import spec from "@culmen/core/specs/message";

describeMessage(renderMarkup(spec), { scripted: false });
