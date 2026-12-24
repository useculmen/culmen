import "./voice-session.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeVoiceSession } from "@culmen/conformance/voice-session";
import spec from "@culmen/core/specs/voice-session";

describeVoiceSession(renderMarkup(spec), { scripted: false });
