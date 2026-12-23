import "./typing-indicator.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeTypingIndicator } from "@culmen/conformance/typing-indicator";
import spec from "@culmen/core/specs/typing-indicator";

describeTypingIndicator(renderMarkup(spec));
