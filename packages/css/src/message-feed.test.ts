import "./conversation.css";
import "./message-feed.css";
import { describeMessageFeed, renderMessageFeedMarkup } from "@culmen/conformance/message-feed";

describeMessageFeed(renderMessageFeedMarkup, { scripted: false });
