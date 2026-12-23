import "./voice-input.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeVoiceInput } from "@culmen/conformance/voice-input";
import spec from "@culmen/core/specs/voice-input";

describeVoiceInput(renderMarkup(spec), { scripted: false });
