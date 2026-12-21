import "./icon-button.css";
import "./message-actions.css";
import {
  describeMessageActions,
  renderMessageActionsMarkup,
} from "@culmen/conformance/message-actions";

describeMessageActions(renderMessageActionsMarkup, { scripted: false });
