import { For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { terminalOutputMessages, parseAnsi, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/terminal-output";
import { useMessages } from "../locale/locale.tsx";

type TerminalOutputSpecProps = SpecProps<typeof spec>;

export interface TerminalOutputProps
  extends
    TerminalOutputSpecProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof TerminalOutputSpecProps | "children"> {
  output: string;
  command?: string | undefined;
  statusLabel?: string | undefined;
}

export function TerminalOutput(props: TerminalOutputProps) {
  const { t } = useMessages(terminalOutputMessages);
  const merged = merge({ status: "succeeded", wrap: false } as const, props);
  const rest = omit(merged, "status", "wrap", "output", "command", "statusLabel", "class");
  return (
    <figure
      {...rest}
      class={["culmen-terminal-output", merged.class]}
      data-status={merged.status}
      data-wrap={merged.wrap ? "" : undefined}
    >
      <figcaption class="culmen-terminal-output__header">
        <Show when={merged.command}>
          <span class="culmen-terminal-output__command">{merged.command}</span>
        </Show>
        <span class="culmen-terminal-output__status">
          {merged.statusLabel ?? t(`terminalOutput.${merged.status}`)}
        </span>
      </figcaption>
      <pre class="culmen-terminal-output__pre" tabindex="0">
        <code class="culmen-terminal-output__code">
          <For each={parseAnsi(merged.output)}>
            {(segment) => (
              <Show when={segment.color || segment.bold || segment.dim} fallback={segment.text}>
                <span
                  data-color={segment.color}
                  data-bold={segment.bold ? "" : undefined}
                  data-dim={segment.dim ? "" : undefined}
                >
                  {segment.text}
                </span>
              </Show>
            )}
          </For>
        </code>
      </pre>
    </figure>
  );
}
