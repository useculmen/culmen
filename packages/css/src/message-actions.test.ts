import "./button.css";
import "./message-actions.css";
import { describeMessageActions } from "@culmen/conformance/message-actions";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/message-actions";

describeMessageActions(renderMarkup(spec), { scripted: false });
