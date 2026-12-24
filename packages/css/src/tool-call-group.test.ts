import "./tool-call.css";
import "./tool-call-group.css";
import {
  describeToolCallGroup,
  renderToolCallGroupMarkup,
} from "@culmen/conformance/tool-call-group";

describeToolCallGroup(renderToolCallGroupMarkup, { scripted: false });
