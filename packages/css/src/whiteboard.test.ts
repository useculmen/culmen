import "./whiteboard.css";
import { describeWhiteboard } from "@culmen/conformance/whiteboard";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/whiteboard";

describeWhiteboard(renderMarkup(spec), { scripted: false });
