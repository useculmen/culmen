import "./tags-input.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeTagsInput } from "@culmen/conformance/tags-input";
import spec from "@culmen/core/specs/tags-input";

describeTagsInput(renderMarkup(spec), { scripted: false });
