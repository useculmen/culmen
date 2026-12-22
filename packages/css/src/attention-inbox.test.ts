import "./attention-inbox.css";
import { describeAttentionInbox } from "@culmen/conformance/attention-inbox";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/attention-inbox";

describeAttentionInbox(renderMarkup(spec), { scripted: false });
