import "./log-viewer.css";
import { describeLogViewer, renderLogViewerMarkup } from "@culmen/conformance/log-viewer";

describeLogViewer(renderLogViewerMarkup, { scripted: false });
