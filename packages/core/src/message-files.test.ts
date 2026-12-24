import { expect, test } from "vitest";
import { contentBlockFile, mediaFile } from "./message-files.ts";

const fromUrl = (value: string) =>
  mediaFile({ type: "document", source: { type: "url", value } }, "f")?.url;

test("leaves out an address that could run code or has no bytes", () => {
  for (const url of [
    "javascript:alert(1)",
    " java\nscript:alert(1)",
    "file:///etc/passwd",
    "data:text/html,<script>alert(1)</script>",
    "DATA: Text/HTML;base64,PHA+",
    "data:application/xhtml+xml,<p/>",
    "data:text/xml,<p/>",
  ])
    expect(fromUrl(url)).toBeUndefined();
  for (const url of [
    "https://a.test/a.html",
    "/a.pdf",
    "data:image/svg+xml,<svg/>",
    "data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,UEs=",
  ])
    expect(fromUrl(url)).toBe(url);
  expect(mediaFile({ type: "image", source: { type: "data", value: "iVBO" } }, "f")).toEqual({
    id: "f",
    kind: "image",
  });
});

test("keeps a resource that holds text", () => {
  const resource = { uri: "file:///work/notes.md", mimeType: "text/markdown", text: "# Café" };
  expect(contentBlockFile({ type: "resource", resource }, "f")).toEqual({
    id: "f",
    kind: "document",
    name: "notes.md",
    mediaType: "text/markdown",
    url: "data:text/markdown;charset=utf-8,%23%20Caf%C3%A9",
  });
});
