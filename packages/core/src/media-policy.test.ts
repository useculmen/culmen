import { expect, test } from "vitest";
import { allowedMediaUrl, holdsMedia } from "./media-policy.ts";

const playlist = "#EXTM3U\n#EXTINF:1,\nhttps://a.example/seen.ts";

test.each([
  ["data:image/png;base64,AAAA", "image", true],
  ["data:image/svg+xml,%3Csvg/%3E", "image", true],
  ["data:audio/mpeg;base64,SUQzBAAAAAA=", "audio", true],
  ["data:video/mp4;codecs=avc1;base64,AAAAIGZ0eXA=", "video", true],
  ["blob:https://app.example/1", "video", true],
  ["https://a.example/a.png", "image", false],
  ["/a.png", "image", false],
  ["data:text/html,Hello", "image", false],
  ["data:image/png;base64,AAAA", "video", false],
  [`data:audio/mpeg;base64,${btoa(playlist)}`, "audio", false],
  [`data:audio/mpeg;base64, ${btoa(playlist)}`, "audio", false],
  [`data:audio/mpeg;base64,\n${btoa(playlist)}`, "audio", false],
  [`data:audio/mpeg;base64,%49${btoa(playlist).slice(1)}`, "audio", false],
  [`data:video/mp4,${encodeURIComponent(playlist)}`, "video", false],
  ["data:audio/mpegurl;base64,aHR0cHM6Ly9h", "audio", false],
] as const)("knows whether %s holds its %s and loads nothing else", (url, kind, holds) => {
  expect(holdsMedia(url, kind)).toBe(holds);
});

test("allows the origins the app lists, or what its function returns", () => {
  const url = "https://a.example/a.png";
  expect(allowedMediaUrl(url, "image")).toBeUndefined();
  expect(allowedMediaUrl(url, "image", ["https://a.example"])).toBe(url);
  expect(allowedMediaUrl(url, "image", (given) => `/media?u=${given}`)).toBe(`/media?u=${url}`);
});
