import spec from "@culmen/core/specs/button-link";
import type { IconName } from "@culmen/icons";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { describeStatic, type StaticContract, type StaticRender } from "./static.ts";

export type ButtonLinkContract = StaticContract<typeof spec> & {
  children: string;
  href: string;
  startIcon?: IconName;
  endIcon?: IconName;
};

export type Render = (props: ButtonLinkContract, container: HTMLElement) => () => void;

const look = (node: HTMLElement) => {
  const { width, height } = node.getBoundingClientRect();
  const { color, backgroundColor, borderColor, textDecorationLine } = getComputedStyle(node);
  return {
    width: width.toFixed(2),
    height: height.toFixed(2),
    color,
    backgroundColor,
    borderColor,
    textDecorationLine,
  };
};

export function describeButtonLink(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(
    spec,
    render as StaticRender<typeof spec>,
    { children: "New project", href: "#new" } as ButtonLinkContract,
  );

  describe("ButtonLink behavior", () => {
    test("is a link that Enter follows and Space does not", async () => {
      const root = mount();
      const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
      root.addEventListener("click", onClick);
      expect(root.localName).toBe("a");
      expect(root.getAttribute("href")).toBe("#new");
      root.focus();
      await userEvent.keyboard(" ");
      expect(onClick).not.toHaveBeenCalled();
      await userEvent.keyboard("{Enter}");
      expect(onClick).toHaveBeenCalledOnce();
    });

    test.each(
      spec.props.variant.type.flatMap((variant) =>
        spec.props.size.type.map((size) => [variant, size] as const),
      ),
    )("looks like a %s button at size %s", (variant, size) => {
      const link = mount({ variant, size });
      const button = document.createElement("button");
      button.className = "culmen-button";
      Object.assign(button.dataset, { variant, size });
      button.innerHTML = '<span class="culmen-button__label">New project</span>';
      link.after(button);
      expect(look(link)).toEqual(look(button));
    });

    test.runIf(scripted)("draws decorative icons on either side of the label", () => {
      const root = mount({
        startIcon: "add",
        endIcon: "arrow-right",
      } as Partial<ButtonLinkContract>);
      const [start, label, end] = root.children;
      expect(start?.getAttribute("aria-hidden")).toBe("true");
      expect(label?.classList.contains("culmen-button__label")).toBe(true);
      expect(end?.getAttribute("aria-hidden")).toBe("true");
      expect(root.textContent).toBe("New project");
    });
  });
}
