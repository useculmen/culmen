import "./request-inbox.css";
import { describeRequestInbox } from "@culmen/conformance/request-inbox";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/request-inbox";

describeRequestInbox(renderMarkup(spec), { scripted: false });
