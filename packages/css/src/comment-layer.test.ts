import "./comment-layer.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeCommentLayer } from "@culmen/conformance/comment-layer";
import spec from "@culmen/core/specs/comment-layer";

describeCommentLayer(renderMarkup(spec), { scripted: false });
