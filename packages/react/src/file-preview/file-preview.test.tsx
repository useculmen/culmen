import "@culmen/css/file-preview.css";
import { describeFilePreview } from "@culmen/conformance/file-preview";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, onTestFinished, test, vi } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { FilePreview } from "./file-preview.tsx";

describeFilePreview(({ class: className, ...props }, container) =>
  mount(<FilePreview fileName="lease.pdf" {...props} className={className} />, container),
);

test("shows the icon for a picture that failed before React hydrated", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.body.appendChild(document.createElement("div"));
  const view = <FilePreview fileName="chart.png" src="data:image/png,broken" />;
  host.innerHTML = renderToString(view);
  await expect.poll(() => host.querySelector("img")!.complete).toBe(true);
  const root = await act(async () => hydrateRoot(host, view));
  onTestFinished(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  });
  await expect.poll(() => host.querySelector("img")).toBeNull();
  expect(host.querySelector(".culmen-icon")).not.toBeNull();
});
