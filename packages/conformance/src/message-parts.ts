import spec from "@culmen/core/specs/message-parts";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export function describeMessageParts(render: Render) {
  const mount = describeStatic(spec, render);

  describe("MessageParts", () => {
    test("shows the parts in order, and the sources last", () => {
      const classes = [...mount().children].map((part) => [...part.classList].at(-1));
      expect(classes).toEqual([
        "culmen-tool-call-group",
        "culmen-markdown",
        "culmen-message-parts__file",
        "culmen-sources",
      ]);
    });

    test("names a file by its link", () => {
      const link = mount().querySelector("a.culmen-message-parts__file")!;
      expect(link.textContent).toBe("upload.log");
      expect(link.getAttribute("rel")).toBe("noreferrer");
    });
  });
}
