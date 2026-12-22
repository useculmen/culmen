import "@culmen/css/progress.css";
import { describeProgress, progressFixture } from "@culmen/conformance/progress";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, test } from "vitest";
import { Progress } from "./progress.tsx";

describe("parts", () => {
  describeProgress((props, container) => {
    const dispose = render(
      () => (
        <Progress.Root {...props}>
          <Progress.Label>{progressFixture.label}</Progress.Label>
          <Progress.Value />
          <Progress.Track>
            <Progress.Indicator />
          </Progress.Track>
        </Progress.Root>
      ),
      container,
    );
    flush();
    return dispose;
  });
});

describe("whole", () => {
  describeProgress((props, container) => {
    const dispose = render(() => <Progress {...props} label={progressFixture.label} />, container);
    flush();
    return dispose;
  });
});

test("shows that the length is unknown when it has no value", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <Progress label="Uploading report" />, container);
  flush();
  const bar = container.querySelector("[role=progressbar]")!;
  expect(bar.hasAttribute("data-indeterminate")).toBe(true);
  expect(bar.hasAttribute("aria-valuenow")).toBe(false);
  dispose();
  container.remove();
});
