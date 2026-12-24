import "@culmen/css/link-preview.css";
import { describeLinkPreview } from "@culmen/conformance/link-preview";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { LinkPreview } from "./link-preview.tsx";

describeLinkPreview(({ class: className, ...props }, container) =>
  mount(<LinkPreview {...props} className={className} />, container),
);

const disposers: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
});

const link = { href: "https://example.com/guide", title: "Retry uploads safely" };
const broken = "data:image/png,x";
const drawn =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='9' height='9'/%3E";
const picture = () => document.querySelector("img");

test("shows a new picture after one that did not load", async () => {
  const { dispose, set } = mountWith(
    broken,
    (image) => <LinkPreview {...link} image={image} />,
    document.body,
  );
  disposers.push(dispose);
  await expect.poll(picture).toBeNull();
  set(drawn);
  await expect.poll(() => picture()?.naturalWidth).toBe(9);
});

test("leaves out a picture that failed before React hydrates", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.body.appendChild(document.createElement("div"));
  const element = <LinkPreview {...link} image={broken} />;
  host.innerHTML = renderToString(element);
  await expect.poll(() => picture()!.complete).toBe(true);
  await new Promise((resolve) => setTimeout(resolve, 50));
  const root = await act(async () => hydrateRoot(host, element));
  expect(picture()).toBeNull();
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
  host.remove();
});
