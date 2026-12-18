import "./tool-call.css";
import { describeToolCall, renderToolCallMarkup } from "@culmen/conformance/tool-call";

describeToolCall(renderToolCallMarkup, { scripted: false });
