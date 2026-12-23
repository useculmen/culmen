import "./media-viewer.css";
import { describeMediaViewer, renderMediaViewerMarkup } from "@culmen/conformance/media-viewer";

describeMediaViewer(renderMediaViewerMarkup, { scripted: false });
