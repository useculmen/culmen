import "./link-preview.css";
import { describeLinkPreview, renderLinkPreviewMarkup } from "@culmen/conformance/link-preview";

describeLinkPreview(renderLinkPreviewMarkup, { scripted: false });
