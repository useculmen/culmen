import "@culmen/css/sparkline.css";
import { describeSparkline, sparklineFixture } from "@culmen/conformance/sparkline";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, test } from "vitest";
import { Sparkline } from "./sparkline.tsx";

describeSparkline((props, container) => {
  const dispose = render(() => <Sparkline {...sparklineFixture} {...props} />, container);
  flush();
  return dispose;
});

test("a decorative line is hidden from assistive technology", () => {
  const dispose = render(() => <Sparkline values={[1, 2]} decorative />, document.body);
  flush();
  const root = document.querySelector(".culmen-sparkline")!;
  expect(root.getAttribute("aria-hidden")).toBe("true");
  expect(root.hasAttribute("role")).toBe(false);
  dispose();
});
