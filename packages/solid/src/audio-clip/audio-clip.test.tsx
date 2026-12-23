import "@culmen/css/audio-clip.css";
import { describeAudioClip } from "@culmen/conformance/audio-clip";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { AudioClip } from "./audio-clip.tsx";

describeAudioClip((props, container) => {
  const dispose = render(() => <AudioClip {...props} />, container);
  flush();
  return dispose;
});
