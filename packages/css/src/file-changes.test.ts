import "./file-changes.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeFileChanges } from "@culmen/conformance/file-changes";
import spec from "@culmen/core/specs/file-changes";

describeFileChanges(renderMarkup(spec));
