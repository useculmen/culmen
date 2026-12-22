import "./prompt-input.css";
import { describePromptInput, renderPromptInputMarkup } from "@culmen/conformance/prompt-input";

describePromptInput(renderPromptInputMarkup, { scripted: false });
