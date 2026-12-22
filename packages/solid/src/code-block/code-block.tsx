import { createSignal, merge, omit, onCleanup } from "solid-js";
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
import { CodeTokens } from "./code-tokens.tsx";
import { useMessages } from "../locale/locale.tsx";

type CodeBlockSpecProps = SpecProps<typeof spec>;

export interface CodeBlockProps
  extends
    CodeBlockSpecProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof CodeBlockSpecProps | "children"> {
  code: string;
  language?: string;
  copyLabel?: string;
  copiedLabel?: string;
  highlight?: CodeHighlighter | null;
}

export function CodeBlock(props: CodeBlockProps) {
  const { t } = useMessages(codeBlockMessages);
  const merged = merge({ wrap: false, highlight: highlightCode } as const, props);
  const rest = omit(
    merged,
    "wrap",
    "code",
    "language",
    "copyLabel",
    "copiedLabel",
    "highlight",
    "class",
  );
  const [status, setStatus] = createSignal("");
  let reset: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(reset));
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
    >
      <figcaption class="culmen-code-block__header">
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
        <code class="culmen-code-block__code">
          <CodeTokens code={merged.code} language={merged.language} highlight={merged.highlight} />
        </code>
      </pre>
      <span class="culmen-code-block__status" role="status">
        {status()}
      </span>
    </figure>
  );
}
