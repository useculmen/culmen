import "./conversation.css";
import "./conversation-window.css";
import {
  describeConversationWindow,
  renderConversationWindowMarkup,
} from "@culmen/conformance/conversation-window";

describeConversationWindow(renderConversationWindowMarkup, { scripted: false });
