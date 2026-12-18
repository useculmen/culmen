import "@culmen/tokens/theme.css";
import "@culmen/css/button.css";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import axe from "axe-core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { Button } from "./button.tsx";
import * as examples from "./button.examples.tsx";
import spec from "@culmen/spec/button";

let dispose: (() => void) | undefined;

const mount = (view: () => ReturnType<typeof Button>) => {
  const host = document.createElement("div");
  host.style.background = "var(--culmen-color-bg-canvas)";
  document.body.append(host);
  dispose = render(view, host);
  flush();
  return host;
};

afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
});

describe.each(["light", "dark"])("examples in %s mode", (mode) => {
  test.each(Object.entries(examples))("%s passes axe", async (_, Example) => {
    document.documentElement.dataset.mode = mode;
    const host = mount(() => <Example />);
    const { violations } = await axe.run(host);
    expect(violations.map((violation) => violation.id)).toEqual([]);
  });
});

describe("spec conformance", () => {
  test("renders the root part with its role and defaults", () => {
    const host = mount(() => <Button>Save</Button>);
    const root = host.querySelector(spec.parts.root.element)!;
    expect(root.getAttribute("type")).toBe(spec.props.type.default);
    expect(root.dataset.variant).toBe(spec.props.variant.default);
    expect(root.dataset.size).toBe(spec.props.size.default);
  });

  test("exposes every documented data attribute", () => {
    const host = mount(() => <Button loading>Save</Button>);
    const root = host.querySelector("button")!;
    for (const attribute of spec.dataAttributes) expect(root.hasAttribute(attribute)).toBe(true);
  });

  test("defines every documented CSS variable", () => {
    const host = mount(() => <Button>Save</Button>);
    const style = getComputedStyle(host.querySelector("button")!);
    for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
  });
});

describe("behavior", () => {
  test.each(["{Enter}", " "])("activates with %s", async (key) => {
    const onClick = vi.fn();
    const host = mount(() => <Button onClick={onClick}>Save</Button>);
    host.querySelector("button")!.focus();
    await userEvent.keyboard(key);
    expect(onClick).toHaveBeenCalledOnce();
  });

  test("ignores activation while loading and keeps focus and its name", async () => {
    const onClick = vi.fn();
    const host = mount(() => (
      <Button loading onClick={onClick}>
        Save
      </Button>
    ));
    const root = host.querySelector("button")!;
    root.focus();
    await userEvent.click(root, { force: true });
    await userEvent.keyboard("{Enter}");
    expect(onClick).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(root);
    expect(root.getAttribute("aria-disabled")).toBe("true");
    expect(root.textContent).toBe("Save");
  });

  test("does not submit its form while loading", async () => {
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    const host = mount(() => (
      <form onSubmit={onSubmit}>
        <Button type="submit" loading>
          Send
        </Button>
      </form>
    ));
    await userEvent.click(host.querySelector("button")!, { force: true });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("forwards class and native attributes to the root", () => {
    const host = mount(() => (
      <Button class="app-save" name="intent" value="save">
        Save
      </Button>
    ));
    const root = host.querySelector("button")!;
    expect(root.classList.contains("culmen-button")).toBe(true);
    expect(root.classList.contains("app-save")).toBe(true);
    expect(root.name).toBe("intent");
  });

  test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
    const host = mount(() => <Button size="sm">Go</Button>);
    const { width, height } = host.querySelector("button")!.getBoundingClientRect();
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
  });
});

describe("forced colors", () => {
  test.runIf(server.browser === "chromium")(
    "keeps a visible boundary on every variant and shows disabled in GrayText",
    async () => {
      await commands.emulateForcedColors(true);
      try {
        const host = mount(() => (
          <>
            <examples.Variants />
            <examples.Disabled />
          </>
        ));
        const probe = document.createElement("span");
        probe.style.color = "GrayText";
        host.append(probe);
        const grayText = getComputedStyle(probe).color;
        const buttons = [...host.querySelectorAll("button")];
        for (const button of buttons) {
          const style = getComputedStyle(button);
          expect(style.borderTopStyle).toBe("solid");
          expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
          expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
        }
        expect(getComputedStyle(buttons.at(-1)!).color).toBe(grayText);
      } finally {
        await commands.emulateForcedColors(false);
      }
    },
  );
});
