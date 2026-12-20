import "./attachments.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeAttachments } from "@culmen/conformance/attachments";
import spec from "@culmen/core/specs/attachments";

describeAttachments(renderMarkup(spec));
