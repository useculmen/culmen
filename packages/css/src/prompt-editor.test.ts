import "./prompt-editor.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describePromptEditor } from "@culmen/conformance/prompt-editor";
import spec from "@culmen/core/specs/prompt-editor";

describePromptEditor(renderMarkup(spec));
