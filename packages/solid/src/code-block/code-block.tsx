import { createSignal, merge, omit, onCleanup, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  codeBlockMessages,
  highlightCode,
  type CodeHighlighter,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/code-block";
import { copiedIcon, copyIcon } from "@culmen/icons";
import { IconButton } from "../icon-button/icon-button.tsx";
import { codeToken, CodeTokens } from "./code-tokens.tsx";
import { createLines, FoldButton, LineList, linesKeys, type LinesProps } from "./lines.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

type CodeBlockSpecProps = SpecProps<typeof spec>;

export interface CodeBlockProps
  extends
    CodeBlockSpecProps,
    Omit<LinesProps, keyof CodeBlockSpecProps>,
    Omit<
      JSX.HTMLAttributes<HTMLElement>,
      keyof CodeBlockSpecProps | keyof LinesProps | "children"
    > {
  code: string;
  language?: string | undefined;
  fileName?: string;
  copyLabel?: string;
  copiedLabel?: string;
  highlight?: CodeHighlighter | null;
}

export function CodeBlock(props: CodeBlockProps) {
  const { t } = useMessages(codeBlockMessages);
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const merged = merge({ wrap: false, highlight: highlightCode } as const, props);
  const rest = omit(
    merged,
    "wrap",
    "code",
    "language",
    "fileName",
    ...linesKeys,
    "copyLabel",
    "copiedLabel",
    "highlight",
    "class",
  );
  const [status, setStatus] = createSignal("");
  let reset: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(reset));
  const lines = createLines(merged, () => {
    const tokens =
      merged.highlight && merged.language
        ? merged.highlight(merged.code, merged.language)
        : undefined;
    return tokens ?? [{ text: merged.code, kind: null }];
  });
  const copy = async () => {
    await navigator.clipboard.writeText(merged.code);
    setStatus(merged.copiedLabel ?? t("codeBlock.copied"));
    clearTimeout(reset);
    reset = setTimeout(() => setStatus(""), 2000);
  };
  return (
    <figure
      {...rest}
      class={["culmen-code-block", merged.class]}
      data-wrap={merged.wrap ? "" : undefined}
      data-line-numbers={merged.lineNumbers ? "" : undefined}
    >
      <figcaption class="culmen-code-block__header">
        <Show when={merged.fileName}>
          <span class="culmen-code-block__file">{merged.fileName}</span>
        </Show>
        <span class="culmen-code-block__language">{merged.language}</span>
        <IconButton
          class="culmen-code-block__copy"
          icon={status() ? copiedIcon : copyIcon}
          aria-label={merged.copyLabel ?? t("codeBlock.copy")}
          size="sm"
          onClick={copy}
        />
      </figcaption>
      <pre class="culmen-code-block__pre" tabindex="0">
        <code class="culmen-code-block__code" style={lines.digits()}>
          <Show
            when={lines.split()}
            fallback={
              <CodeTokens
                code={merged.code}
                language={merged.language}
                highlight={merged.highlight}
              />
            }
          >
            <LineList lines={lines}>{codeToken}</LineList>
          </Show>
        </code>
      </pre>
      <FoldButton lines={lines}>
        {lines.expanded()
          ? t("codeBlock.showLess")
          : t("codeBlock.showAll", { count: lines.total() })}
      </FoldButton>
      <span class="culmen-code-block__status" role="status" ref={speaker}>
        {status()}
      </span>
    </figure>
  );
}
