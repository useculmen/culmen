import "./inline-edit.css";
import { describeInlineEdit } from "@culmen/conformance/inline-edit";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/inline-edit";

describeInlineEdit(renderMarkup(spec), { scripted: false });
