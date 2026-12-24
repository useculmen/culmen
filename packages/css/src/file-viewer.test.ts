import "./file-viewer.css";
import { describeFileViewer, renderFileViewerMarkup } from "@culmen/conformance/file-viewer";

describeFileViewer(renderFileViewerMarkup, { scripted: false });
