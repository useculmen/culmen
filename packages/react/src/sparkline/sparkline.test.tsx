import "@culmen/css/sparkline.css";
import { describeSparkline, sparklineFixture } from "@culmen/conformance/sparkline";
import { afterEach, expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Sparkline } from "./sparkline.tsx";

describeSparkline(({ class: className, ...props }, container) =>
  mount(<Sparkline {...sparklineFixture} {...props} className={className} />, container),
);

const disposers: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
});

test("a decorative line is hidden from assistive technology", () => {
  disposers.push(mount(<Sparkline values={[1, 2]} decorative />, document.body));
  const root = document.querySelector(".culmen-sparkline")!;
  expect(root.getAttribute("aria-hidden")).toBe("true");
  expect(root.hasAttribute("role")).toBe(false);
  expect(root.hasAttribute("decorative")).toBe(false);
});
