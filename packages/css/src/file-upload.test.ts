import "./field.css";
import "./file-upload.css";
import { describeFileUpload } from "@culmen/conformance/file-upload";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/file-upload";

describeFileUpload(
  ({ defaultValue: _defaultValue, ...props }, container) => renderMarkup(spec)(props, container),
  { scripted: false },
);
