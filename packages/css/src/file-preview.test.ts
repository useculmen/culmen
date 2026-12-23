import "./file-preview.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeFilePreview } from "@culmen/conformance/file-preview";
import spec from "@culmen/core/specs/file-preview";

describeFilePreview(renderMarkup(spec), { scripted: false });
