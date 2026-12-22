import type { ChangeDetails } from "@culmen/core";
import type { A2uiRendererMessage } from "@culmen/core/adapters/a2ui-messages";
import type { A2uiValue } from "@culmen/core/adapters/a2ui";
import spec from "@culmen/core/specs/generative-markdown";
import { describe, expect, test } from "vitest";
import { describeStatic } from "./static.ts";

export interface GenerativeMarkdownContract {
  children: string;
  streaming?: boolean;
  class?: string;
  data?: A2uiValue;
  defaultData?: A2uiValue;
  onDataChange?: (data: A2uiValue, details: ChangeDetails, path: string) => void;
  onMessage?: (message: A2uiRendererMessage, details: ChangeDetails) => void;
}

export type Render = (props: GenerativeMarkdownContract, container: HTMLElement) => () => void;

export function describeGenerativeMarkdown(render: Render) {
  const mount = describeStatic<typeof spec, GenerativeMarkdownContract>(spec, render, {
    children: "Two plans fit your team.",
  });

  describe("GenerativeMarkdown layout", () => {
    test("keeps a gap between its parts", () => {
      expect(parseFloat(getComputedStyle(mount()).rowGap)).toBe(16);
    });
  });
}
