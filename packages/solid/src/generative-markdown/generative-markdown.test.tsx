import "@culmen/css/generative-markdown.css";
import {
  describeGenerativeMarkdown,
  type GenerativeMarkdownContract,
} from "@culmen/conformance/generative-markdown";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { GenerativeMarkdown, type GenerativeMarkdownProps } from "./generative-markdown.tsx";

describeGenerativeMarkdown((props, container) => {
  const dispose = render(() => <GenerativeMarkdown {...props} />, container);
  flush();
  return dispose;
});

type Props = GenerativeMarkdownContract &
  Pick<GenerativeMarkdownProps, "mention" | "math" | "diagram">;

describe("GenerativeMarkdown", () => {
  let dispose: (() => void) | undefined;

  afterEach(() => {
    dispose?.();
    document.body.replaceChildren();
  });

  const mount = (props: Props) => {
    const [state, setState] = createSignal(props);
    const container = document.body.appendChild(document.createElement("main"));
    dispose = render(() => <GenerativeMarkdown {...state()} />, container);
    flush();
    return {
      container,
      update: (next: Partial<Props>) => {
        setState((before) => ({ ...before, ...next }));
        flush();
      },
    };
  };

  const form = `# Seats

<Card title="Team">
  Up to **ten** people.

  <TextField label="Name" value={{"@path": "/name"}} />
</Card>

<Badge>New</Badge>
`;

  test("draws components among the Markdown", async () => {
    const { container } = mount({ children: form });
    await expect.poll(() => container.querySelector("input")).not.toBeNull();
    expect(container.querySelector("h1")!.textContent).toBe("Seats");
    expect(container.querySelector(".culmen-card strong")!.textContent).toBe("ten");
    await expect.poll(() => container.querySelector(".culmen-badge")?.textContent).toBe("New");
  });

  test("keeps what a person types while the rest arrives", async () => {
    const end = form.indexOf("</Card>");
    const { container, update } = mount({ children: form.slice(0, end), streaming: true });
    await expect.poll(() => container.querySelector("input")).not.toBeNull();
    const input = container.querySelector("input")!;
    await userEvent.type(input, "Ada");
    for (let at = end; at <= form.length; at += 1) update({ children: form.slice(0, at) });
    update({ children: form, streaming: false });
    expect(container.querySelector("input")).toBe(input);
    expect(input.value).toBe("Ada");
    expect(document.activeElement).toBe(input);
  });

  test("gives the app the data and the path that changed", async () => {
    const onDataChange = vi.fn<NonNullable<GenerativeMarkdownContract["onDataChange"]>>();
    const { container } = mount({ children: form, defaultData: { seats: 2 }, onDataChange });
    await expect.poll(() => container.querySelector("input")).not.toBeNull();
    await userEvent.type(container.querySelector("input")!, "A");
    expect(onDataChange).toHaveBeenCalledExactlyOnceWith(
      { seats: 2, name: "A" },
      expect.objectContaining({ source: "keyboard" }),
      "/name",
    );
  });

  test("shows a placeholder while a tag is still arriving", () => {
    const { container } = mount({ children: 'Hello\n\n<Card title="Te', streaming: true });
    expect(container.querySelector(".culmen-skeleton")).not.toBeNull();
    expect(container.textContent).toBe("Hello");
  });

  test("never makes markup or loads an address from what the agent wrote", async () => {
    const { container } = mount({
      children: `<img src="https://attacker.example/a.png">

<Avatar name="Ada Lovelace" src="https://attacker.example/b.png" />
<Link href="javascript:alert(1)">Open</Link>
<Badge><img src=x onerror=alert(1)></Badge>`,
    });
    await expect.poll(() => container.querySelector(".culmen-badge")).not.toBeNull();
    await expect.poll(() => container.querySelector(".culmen-avatar")).not.toBeNull();
    await expect.poll(() => container.querySelector(".culmen-link")).not.toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("[href]")).toBeNull();
  });

  test("draws mentions with the app's element and keeps focus while the rest arrives", async () => {
    const answer = '<Card title="Team">\n  Ask [@Ada](mention:ada) first.\n</Card>\n\nThen ship.';
    const end = answer.indexOf(" first");
    const { container, update } = mount({
      children: answer.slice(0, end),
      streaming: true,
      mention: (mention) => <a href={`#${mention.id}`}>{mention.label}</a>,
    });
    await expect.poll(() => container.querySelector("a")).not.toBeNull();
    const mention = container.querySelector("a")!;
    mention.focus();
    for (let at = end; at <= answer.length; at += 1) update({ children: answer.slice(0, at) });
    update({ streaming: false });
    expect(container.querySelector("a")).toBe(mention);
    expect(document.activeElement).toBe(mention);
    expect(container.textContent).toContain("Then ship.");
  });

  test("draws math and diagrams with the libraries the app passes", async () => {
    const { container } = mount({
      children: 'Take $x^2$\n\n<Badge>New</Badge>\n\n```mermaid\npie\n  "a" : 1\n```',
      math: () => import("temml"),
      diagram: () => import("mermaid"),
    });
    await expect.poll(() => container.querySelector("math msup")).not.toBeNull();
    await expect.poll(() => container.querySelector("figure img")).not.toBeNull();
  });
});
