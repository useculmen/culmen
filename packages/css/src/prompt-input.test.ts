import "./prompt-input.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describePromptInput } from "@culmen/conformance/prompt-input";
import spec from "@culmen/core/specs/prompt-input";

describePromptInput(renderMarkup(spec), { scripted: false });
