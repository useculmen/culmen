import "@culmen/css/markdown.css";
import { describeMarkdown } from "@culmen/conformance/markdown";
import { promptToText } from "@culmen/core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { mount as mountElement, mountWith } from "../story-support/mount.tsx";
import { Markdown } from "./markdown.tsx";
import type { MarkdownProps } from "./types.ts";

const written = (first: string, props: Partial<MarkdownProps>, container: HTMLElement) => {
  const { set, dispose } = mountWith(
    { source: first, streaming: true },
    ({ source, streaming }) => (
      <Markdown {...props} streaming={streaming}>
        {source}
      </Markdown>
    ),
    container,
  );
  const write = (source: string, done = false) => set({ source, streaming: !done });
  return { write, dispose };
};

describeMarkdown(
  ({ class: className, ...props }, container) =>
    mountElement(<Markdown {...props} className={className} />, container),
  (container) => {
    const { write, dispose } = written("", {}, container);
    return { write: async (next, done) => write(next, done), dispose };
  },
);

const link: NonNullable<MarkdownProps["mention"]> = (mention) => (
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

  const mount = (first: string, props: Partial<MarkdownProps>) => {
    const container = document.body.appendChild(document.createElement("main"));
    const view = written(first, props, container);
    dispose = view.dispose;
    return { container, write: view.write };
  };

  test("gives the app what a prompt with a mention wrote", () => {
    const value = "people/ada (lead)";
    const mention = vi.fn(link);
    const { container } = mount(
      promptToText(["Ask ", { type: "mention", value, label: "Ada [L]" }, " today"]),
      { mention },
    );
    expect(mention).toHaveBeenCalledExactlyOnceWith({
      type: "mention",
      id: value,
      label: "@Ada [L]",
    });
    expect(container.textContent).toBe("Ask @Ada [L] today");
  });

  test("draws once and keeps focus while the text streams and settles", () => {
    const mention = vi.fn(link);
    const start = "- Ask [@Ada](mention:ada)";
    const { container, write } = mount(start, { mention });
    const drawn = container.querySelector("a")!;
    drawn.focus();
    for (const next of [" to", " to look", " to look\n- Then", " to look\n- Then\n\nDone."])
      write(start + next);
    write(`${start} to look\n- Then\n\nDone.`, true);
    expect(container.querySelector("a")).toBe(drawn);
    expect(document.activeElement).toBe(drawn);
    expect(mention).toHaveBeenCalledOnce();
  });

  test("draws again when the text is replaced by another mention", () => {
    const { container, write } = mount("Ask [@Ada](mention:ada).", { mention: link });
    write("Ask [@Grace](mention:grace).", true);
    expect(container.querySelector("a")!.getAttribute("href")).toBe("#grace");
    expect(container.textContent).toBe("Ask @Grace.");
  });

  test("shows the label when the app draws nothing", () => {
    const { container } = mount("Ask [@Ada](mention:ada).", { mention: () => undefined });
    expect(container.querySelector(".culmen-markdown__mention")!.textContent).toBe("@Ada");
  });

  test("draws citations, and shows the label of one the app does not know", () => {
    const { container } = mount("Waits grow [1](cite:guide), then stop [2](cite:other).", {
      citation: ({ id, label }) => (id === "guide" ? <a href={`#${id}`}>{label}</a> : undefined),
    });
    expect(container.querySelector("a")!.getAttribute("href")).toBe("#guide");
    expect(container.textContent).toBe("Waits grow 1, then stop [2].");
  });
});
