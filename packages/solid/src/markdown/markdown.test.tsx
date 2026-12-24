import "@culmen/css/markdown.css";
import { describeMarkdown } from "@culmen/conformance/markdown";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { promptToText } from "@culmen/core";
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
