import "@culmen/css/audio-clip.css";
import { describeAudioClip } from "@culmen/conformance/audio-clip";
import { toneUrl } from "@culmen/conformance/samples/tone";
import { Activity, Profiler, StrictMode } from "react";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { AudioClip } from "./audio-clip.tsx";

describeAudioClip(({ class: className, ...props }, container) =>
  mount(<AudioClip {...props} className={className} />, container),
);

const src = toneUrl(12);

const counted = () => {
  const reads = { count: 0 };
  const peaks = new Proxy([0.2, 0.8, 0.4], {
    get: (target, key, receiver) => {
      if (key === "length") reads.count += 1;
      return Reflect.get(target, key, receiver);
    },
  });
  return { peaks, reads };
};

test("renders only what shows the time while a file loads and plays", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const { peaks, reads } = counted();
  let commits = 0;
  const dispose = mount(
    <Profiler id="clip" onRender={() => (commits += 1)}>
      <AudioClip aria-label="Note" src={src} peaks={peaks} />
    </Profiler>,
    container,
  );
  const audio = container.querySelector("audio")!;
  const time = () => container.querySelector(".culmen-audio-clip__time")!.textContent;
  const root = container.querySelector<HTMLElement>(".culmen-audio-clip")!;
  const before = reads.count;
  await expect.poll(time).toBe("0:12");
  audio.currentTime = 6;
  await expect.poll(time).toBe("0:06");
  expect(root.style.getPropertyValue("--culmen-audio-clip-percent")).toBe("50%");
  expect(container.querySelector("input")!.value).toBe("6");
  for (let step = 0; step < 10; step += 1) audio.dispatchEvent(new Event("timeupdate"));
  expect(reads.count).toBe(before);
  expect(commits).toBeGreaterThan(1);
  dispose();
  container.remove();
});

test("pauses when it is hidden, and plays again after it shows", async () => {
  const { dispose, set } = mountWith<"visible" | "hidden">(
    "visible",
    (mode) => (
      <StrictMode>
        <Activity mode={mode}>
          <AudioClip aria-label="Note" src={src} duration={12} />
        </Activity>
      </StrictMode>
    ),
    document.body,
  );
  const audio = document.querySelector("audio")!;
  const play = document.querySelector<HTMLButtonElement>(".culmen-audio-clip__play")!;
  await userEvent.click(play);
  await expect.poll(() => audio.paused).toBe(false);
  set("hidden");
  expect(audio.paused).toBe(true);
  set("visible");
  await expect.poll(() => play.getAttribute("aria-label")).toBe("Play");
  await userEvent.click(play);
  await expect.poll(() => audio.paused).toBe(false);
  dispose();
});

const shownTime = () => document.querySelector(".culmen-audio-clip__time")!.textContent;

test("forgets the time of the last file when the source changes", async () => {
  const { dispose, set } = mountWith(
    src,
    (given) => <AudioClip aria-label="Note" src={given} />,
    document.body,
  );
  await expect.poll(shownTime).toBe("0:12");
  set(toneUrl(3));
  await expect.poll(shownTime).toBe("0:03");
  dispose();
});

test("keeps the style the app gives it", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(
    <AudioClip aria-label="Note" src={src} style={{ maxInlineSize: "20rem" }} />,
    container,
  );
  const root = container.querySelector<HTMLElement>(".culmen-audio-clip")!;
  expect(root.style.maxInlineSize).toBe("20rem");
  expect(root.style.getPropertyValue("--culmen-audio-clip-percent")).toBe("0%");
  dispose();
  container.remove();
});
