import "@culmen/css/markdown.css";
import { describeDrawnMarkdown, describeMarkdown } from "@culmen/conformance/markdown";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { promptToText } from "@culmen/core";
import { CodeBlock } from "../code-block/code-block.tsx";
import { Markdown, type MarkdownProps } from "./markdown.tsx";

describeMarkdown(
  (props, container) => {
    const dispose = render(() => <Markdown {...props} />, container);
    flush();
    return dispose;
  },
  (container) => {
    const [source, setSource] = createSignal("");
    const [streaming, setStreaming] = createSignal(true);
    const dispose = render(
      () => <Markdown streaming={streaming()}>{source()}</Markdown>,
      container,
    );
    return {
      dispose,
      write: async (next, done) => {
        setSource(next);
        setStreaming(!done);
        flush();
      },
    };
  },
);

describeDrawnMarkdown((container) => {
  const [source, setSource] = createSignal("");
  const [streaming, setStreaming] = createSignal(true);
  const dispose = render(
    () => (
      <Markdown
        streaming={streaming()}
        math={() => import("temml")}
        diagram={() => import("mermaid")}
      >
        {source()}
      </Markdown>
    ),
    container,
  );
  return {
    dispose,
    write: async (next, done) => {
      setSource(next);
      setStreaming(!done);
      flush();
    },
  };
});

const link: MarkdownProps["mention"] = (mention) => (
  <a href={`#${encodeURIComponent(mention.id)}`} data-type={mention.type}>
    {mention.label}
  </a>
);

describe("Markdown mentions", () => {
  let dispose: (() => void) | undefined;

  afterEach(() => {
    dispose?.();
    document.body.replaceChildren();
  });

  const mount = (
    first: string,
    mention?: MarkdownProps["mention"],
    citation?: MarkdownProps["citation"],
  ) => {
    const [source, setSource] = createSignal(first);
    const [streaming, setStreaming] = createSignal(true);
    const container = document.body.appendChild(document.createElement("main"));
    dispose = render(
      () => (
        <Markdown streaming={streaming()} {...(mention ? { mention } : {})} citation={citation}>
          {source()}
        </Markdown>
      ),
      container,
    );
    flush();
    return {
      container,
      write: (next: string, done = false) => {
        setSource(next);
        setStreaming(!done);
        flush();
      },
    };
  };

  test("gives the app what PromptEditor wrote", () => {
    const value = "people/ada (lead)";
    const drawn = vi.fn(link!);
    const { container } = mount(
      promptToText(["Ask ", { type: "mention", value, label: "Ada [L]" }, " today"]),
      drawn,
    );
    expect(drawn).toHaveBeenCalledExactlyOnceWith({
      type: "mention",
      id: value,
      label: "@Ada [L]",
    });
    expect(container.textContent).toBe("Ask @Ada [L] today");
  });

  test("draws once and keeps focus while the text streams and settles", () => {
    const drawn = vi.fn(link!);
    const start = "- Ask [@Ada](mention:ada)";
    const { container, write } = mount(start, drawn);
    const mention = container.querySelector("a")!;
    mention.focus();
    for (const next of [" to", " to look", " to look\n- Then", " to look\n- Then\n\nDone."])
      write(start + next);
    write(`${start} to look\n- Then\n\nDone.`, true);
    expect(container.querySelector("a")).toBe(mention);
    expect(document.activeElement).toBe(mention);
    expect(drawn).toHaveBeenCalledOnce();
  });

  test("draws again when the text is replaced by another mention", () => {
    const { container, write } = mount("Ask [@Ada](mention:ada).", link);
    write("Ask [@Grace](mention:grace).", true);
    expect(container.querySelector("a")!.getAttribute("href")).toBe("#grace");
    expect(container.textContent).toBe("Ask @Grace.");
  });

  test("shows the label when the app draws nothing", () => {
    const { container } = mount("Ask [@Ada](mention:ada).", () => undefined);
    expect(container.querySelector(".culmen-markdown__mention")!.textContent).toBe("@Ada");
  });

  test("draws citations, and shows the label of one the app does not know", () => {
    const text = "Waits grow [1](cite:guide), then stop [2](cite:other).";
    const { container } = mount(text, undefined, ({ id, label }) =>
      id === "guide" ? <a href={`#${id}`}>{label}</a> : undefined,
    );
    expect(container.querySelector("a")!.getAttribute("href")).toBe("#guide");
    expect(container.textContent).toBe("Waits grow 1, then stop [2].");
  });

  test("leaves the alignment of what the app draws alone", () => {
    const { container } = mount("Ask [@Ada](mention:ada).", () => (
      <span data-align="center">Card</span>
    ));
    expect(getComputedStyle(container.querySelector("[data-align]")!).textAlign).toBe("start");
  });
});

const settle = async () => {
  await new Promise((resolve) => setTimeout(resolve));
  flush();
};

const renderToString = (tex: string) => `<math><mi>${tex}</mi></math>`;

const wrong = async () => ({}) as never;

describe("Markdown loaders", () => {
  let dispose: (() => void) | undefined;

  afterEach(() => {
    dispose?.();
    document.body.replaceChildren();
  });

  const mount = (first: string, props: Partial<MarkdownProps>) => {
    const [source, setSource] = createSignal(first);
    const container = document.body.appendChild(document.createElement("main"));
    dispose = render(() => <Markdown {...props}>{source()}</Markdown>, container);
    flush();
    return {
      container,
      write: (next: string) => {
        setSource(next);
        flush();
      },
    };
  };

  test("loads each library once, and only when the text needs it", async () => {
    const math = vi.fn(async () => ({ default: { renderToString } }));
    const diagram = vi.fn(async () => ({ createMermaid: () => ({ render: vi.fn() }) }));
    const { container, write } = mount("It costs $5 or $10.\n\n```ts\nx\n```", { math, diagram });
    await settle();
    expect(math).not.toHaveBeenCalled();
    expect(diagram).not.toHaveBeenCalled();
    write("Take $a$ and $b$");
    await settle();
    write("Take $a$ and $b$ and $c$");
    await settle();
    expect(math).toHaveBeenCalledOnce();
    expect(diagram).not.toHaveBeenCalled();
    expect(container.querySelectorAll("math")).toHaveLength(3);
  });

  test("reads math and diagrams as plain Markdown without a loader", () => {
    const { container } = mount("Take $a$\n\n```mermaid\npie\n```", {});
    expect(container.querySelector(".culmen-markdown__formula, figure")).toBeNull();
    expect(container.querySelector("code")!.dataset.language).toBe("mermaid");
  });

  test("keeps the source when a library does not load, and tries again for the next one", async () => {
    const math = vi
      .fn<() => Promise<{ default: { renderToString: typeof renderToString } }>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue({ default: { renderToString } });
    const { container, write } = mount("Take $a$", { math });
    await settle();
    expect(container.textContent).toBe("Take $a$");
    write("Take $a$ and $b$");
    await settle();
    expect(container.querySelectorAll("math")).toHaveLength(2);
  });

  test("shows the source when a loader gives something else than the library", async () => {
    const { container } = mount("Take $a$\n\n```mermaid\npie\n```", {
      math: wrong,
      diagram: wrong,
    });
    await settle();
    expect(container.textContent).toBe("Take $a$pie");
  });

  test("never shows a late picture of old text", async () => {
    const waiting = new Map<string, (width: number) => void>();
    const draw = (_id: string, source: string) =>
      new Promise<{ svg: string; width: number; height: number }>((resolve) => {
        waiting.set(source, (width) =>
          resolve({ svg: '<svg xmlns="http://www.w3.org/2000/svg"/>', width, height: 10 }),
        );
      });
    const { container, write } = mount("```mermaid\nold\n```", {
      diagram: async () => ({ createMermaid: () => ({ render: draw }) }),
    });
    await settle();
    write("```mermaid\nnew\n```");
    await settle();
    waiting.get("new")!(200);
    await settle();
    expect(container.querySelector("img")!.width).toBe(200);
    waiting.get("old")!(100);
    await settle();
    expect(container.querySelector("img")!.width).toBe(200);
    write("```mermaid\nnewer\n```");
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("pre")!.textContent).toBe("newer");
  });
});

describe("Markdown code", () => {
  let dispose: (() => void) | undefined;

  afterEach(() => {
    dispose?.();
    document.body.replaceChildren();
  });

  const mount = (first: string, code: MarkdownProps["code"]) => {
    const [source, setSource] = createSignal(first);
    const [streaming, setStreaming] = createSignal(true);
    const container = document.body.appendChild(document.createElement("main"));
    dispose = render(
      () => (
        <Markdown streaming={streaming()} code={code}>
          {source()}
        </Markdown>
      ),
      container,
    );
    flush();
    return {
      container,
      write: (next: string, done = false) => {
        setSource(next);
        setStreaming(!done);
        flush();
      },
    };
  };

  test("keeps the block an app draws, and its focus, while the code streams", () => {
    const start = "Run this:\n\n```sh\npnpm";
    const { container, write } = mount(start, (block) => <CodeBlock {...block} />);
    const copy = container.querySelector("button")!;
    copy.focus();
    write(`${start} add`);
    write(`${start} add culmen\n\`\`\`\n\nThen build.`, true);
    expect(container.querySelector("button")).toBe(copy);
    expect(document.activeElement).toBe(copy);
    expect(container.querySelector("pre")!.textContent).toBe("pnpm add culmen");
    expect(container.querySelector("figcaption")!.textContent).toBe("sh");
  });

  test("lets an app choose by a language that is still being written", () => {
    const { container, write } = mount("```", (block) =>
      block.language === "json" ? <b>{block.code}</b> : undefined,
    );
    for (const next of ["j", "js", "jso", "json", "json\n", "json\n[1", "json\n[1]"])
      write(`\`\`\`${next}`);
    const drawn = container.querySelector("b")!;
    write("```json\n[1]\n```\n\nDone.", true);
    expect(container.querySelector("b")).toBe(drawn);
    expect(drawn.textContent).toBe("[1]");
    expect(container.querySelector("pre")).toBeNull();
  });

  test("shows plain code when the app draws nothing", () => {
    const { container } = mount("```ts\nlet x\n```", () => undefined);
    expect(container.querySelector<HTMLElement>("pre code")!.dataset.language).toBe("ts");
    expect(container.textContent).toBe("let x");
  });
});
