import "./chat-widget.css";
import { describeChatWidget, renderChatWidgetMarkup } from "@culmen/conformance/chat-widget";

describeChatWidget(renderChatWidgetMarkup, { scripted: false });
