import "./message-parts.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeMessageParts } from "@culmen/conformance/message-parts";
import spec from "@culmen/core/specs/message-parts";

describeMessageParts(renderMarkup(spec));
