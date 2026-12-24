import "./comments.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeComments } from "@culmen/conformance/comments";
import spec from "@culmen/core/specs/comments";

describeComments(renderMarkup(spec), { scripted: false });
