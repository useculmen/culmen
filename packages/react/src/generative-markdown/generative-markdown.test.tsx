import "@culmen/css/generative-markdown.css";
import {
  describeGenerativeMarkdown,
  type GenerativeMarkdownContract,
} from "@culmen/conformance/generative-markdown";
import { createChange } from "@culmen/core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { culmenCatalog } from "../a2ui-catalog/index.ts";
import type { A2uiRenderer } from "../a2ui-surface/index.ts";
import { mount as draw, mountWith } from "../story-support/mount.tsx";
import { GenerativeMarkdown, type GenerativeMarkdownProps } from "./index.ts";

describeGenerativeMarkdown(({ class: className, ...props }, container) =>
  draw(<GenerativeMarkdown {...props} className={className} />, container),
);

type Props = Omit<GenerativeMarkdownContract, "class"> &
  Pick<GenerativeMarkdownProps, "mention" | "math" | "diagram">;

const Both: A2uiRenderer = ({ node, setValue }) => (
  <button
    onClick={() => {
      setValue("first", 1, createChange("press"));
      setValue("second", 2, createChange("press"));
    }}
  >
    {`${String(node.props["first"])}/${String(node.props["second"])}`}
  </button>
);

describe("GenerativeMarkdown", () => {
  let dispose: (() => void) | undefined;

  afterEach(() => {
    dispose?.();
    document.body.replaceChildren();
  });

  const mount = (props: Props) => {
    let given = props;
    const container = document.body.appendChild(document.createElement("main"));
    const live = mountWith(given, (now) => <GenerativeMarkdown {...now} />, container);
    dispose = live.dispose;
    return {
      container,
      update: (next: Partial<Props>) => {
        given = { ...given, ...next };
        live.set(given);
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

  test("draws only the text that is arriving, and keeps a mention that is drawn inline", async () => {
    const drawn: string[] = [];
    const Counted: A2uiRenderer = ({ node }) => {
      drawn.push(node.id);
      return <input aria-label="Seat" />;
    };
    const catalog = { ...culmenCatalog, components: { Badge: Counted } };
    const answer = "Ask [@Ada](mention:ada).\n\n<Badge>New</Badge>\n\nThen ship.";
    const container = document.body.appendChild(document.createElement("main"));
    const live = mountWith(
      answer,
      (text) => (
        <GenerativeMarkdown
          streaming
          catalog={{ ...catalog }}
          mention={({ label }) => <button>{label}</button>}
        >
          {text}
        </GenerativeMarkdown>
      ),
      container,
    );
    dispose = live.dispose;
    const kept = [container.querySelector("button"), container.querySelector("input")];
    expect(drawn).toHaveLength(1);
    live.set(`${answer} Today.`);
    expect(container.textContent).toContain("Then ship. Today.");
    expect(drawn).toHaveLength(1);
    expect([container.querySelector("button"), container.querySelector("input")]).toEqual(kept);
  });

  test("keeps both of two values that change in one press", async () => {
    const container = document.body.appendChild(document.createElement("main"));
    dispose = draw(
      <GenerativeMarkdown
        defaultData={{ first: 0, second: 0 }}
        catalog={{ ...culmenCatalog, components: { ...culmenCatalog.components, Both } }}
      >
        {`<Both first={{"@path": "/first"}} second={{"@path": "/second"}} />`}
      </GenerativeMarkdown>,
      container,
    );
    const button = container.querySelector("button")!;
    await userEvent.click(button);
    expect(button.textContent).toBe("1/2");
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
