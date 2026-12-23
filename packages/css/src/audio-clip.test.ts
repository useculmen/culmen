import "./audio-clip.css";
import { describeAudioClip, renderAudioClipMarkup } from "@culmen/conformance/audio-clip";

describeAudioClip(renderAudioClipMarkup, { scripted: false });
