import "@culmen/css/audio-clip.css";
import { describeAudioClip } from "@culmen/conformance/audio-clip";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { AudioClip } from "./audio-clip.tsx";

describeAudioClip((props, container) => {
  const dispose = render(() => <AudioClip {...props} />, container);
  flush();
  return dispose;
});

test.each(["max-inline-size: 20rem", { "max-inline-size": "20rem" }])(
  "keeps the style the app gives it",
  (style) => {
    const host = document.body.appendChild(document.createElement("div"));
    const dispose = render(() => <AudioClip aria-label="Note" src="" style={style} />, host);
    onTestFinished(() => {
      dispose();
      host.remove();
    });
    flush();
    const root = host.querySelector<HTMLElement>(".culmen-audio-clip")!;
    expect(root.style.maxInlineSize).toBe("20rem");
    expect(root.style.getPropertyValue("--culmen-audio-clip-percent")).toBe("0%");
  },
);
