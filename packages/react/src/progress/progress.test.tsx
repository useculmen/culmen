import "@culmen/css/progress.css";
import { describeProgress, progressFixture } from "@culmen/conformance/progress";
import { describe, expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Progress } from "./index.ts";

describe("parts", () => {
  describeProgress(({ class: className, ...props }, container) =>
    mount(
      <Progress.Root {...props} className={className}>
        <Progress.Label>{progressFixture.label}</Progress.Label>
        <Progress.Value />
        <Progress.Track>
          <Progress.Indicator />
        </Progress.Track>
      </Progress.Root>,
      container,
    ),
  );
});

describe("whole", () => {
  describeProgress(({ class: className, ...props }, container) =>
    mount(<Progress {...props} className={className} label={progressFixture.label} />, container),
  );
});

test("shows that the length is unknown when it has no value", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(<Progress label="Uploading report" />, container);
  const bar = container.querySelector("[role=progressbar]")!;
  expect(bar.hasAttribute("data-indeterminate")).toBe(true);
  expect(bar.hasAttribute("aria-valuenow")).toBe(false);
  dispose();
  container.remove();
});
