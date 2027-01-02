import { createEffect, createMemo, createSignal, For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  followScroll,
  parseAnsi,
  scrollToEnd,
  terminalOutputMessages,
  type AnsiSegment,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/terminal-output";
import { arrowDownIcon } from "@culmen/icons";
import {
  createLines,
  FoldButton,
  LineList,
  linesKeys,
  type LinesProps,
} from "../code-block/lines.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";

type TerminalOutputSpecProps = SpecProps<typeof spec>;

export interface TerminalOutputProps
  extends
    TerminalOutputSpecProps,
    Omit<LinesProps, keyof TerminalOutputSpecProps>,
    Omit<
      JSX.HTMLAttributes<HTMLElement>,
      keyof TerminalOutputSpecProps | keyof LinesProps | "children"
    > {
  output: string;
  command?: string | undefined;
  statusLabel?: string | undefined;
  jumpLabel?: string | undefined;
}

const ansiSegment = (segment: () => AnsiSegment) => (
  <Show when={segment().color || segment().bold || segment().dim} fallback={segment().text}>
    <span
      data-color={segment().color}
      data-bold={segment().bold ? "" : undefined}
      data-dim={segment().dim ? "" : undefined}
    >
      {segment().text}
    </span>
  </Show>
);

export function TerminalOutput(props: TerminalOutputProps) {
  const { t } = useMessages(terminalOutputMessages);
  const merged = merge({ status: "done", wrap: false, follow: false } as const, props);
  const rest = omit(
    merged,
    "status",
    "wrap",
    "follow",
    "output",
    "command",
    "statusLabel",
    "jumpLabel",
    ...linesKeys,
    "class",
  );
  const segments = createMemo(() => parseAnsi(merged.output));
  const lines = createLines(merged, segments);
  const [away, setAway] = createSignal(false);
  let viewport!: HTMLPreElement;
  let content!: HTMLElement;
  createEffect(
    () => merged.follow,
    (follow) => {
      if (!follow) return;
      setAway(false);
      return followScroll(viewport, content, (following) => setAway(!following), {
        appendOnly: true,
      });
    },
  );
  return (
    <figure
      {...rest}
      class={["culmen-terminal-output", merged.class]}
      data-status={merged.status}
      data-wrap={merged.wrap ? "" : undefined}
      data-line-numbers={merged.lineNumbers ? "" : undefined}
      data-follow={merged.follow ? "" : undefined}
    >
      <figcaption class="culmen-terminal-output__header">
        <Show when={merged.command}>
          <span class="culmen-terminal-output__command" translate="no">
            {merged.command}
          </span>
        </Show>
        <span class="culmen-terminal-output__status">
          {merged.statusLabel ?? t(`terminalOutput.${merged.status}`)}
        </span>
      </figcaption>
      <pre ref={viewport} class="culmen-terminal-output__pre" tabindex="0">
        <code ref={content} class="culmen-terminal-output__code" style={lines.digits()}>
          <Show
            when={lines.split()}
            fallback={
              <For each={segments()} keyed={false}>
                {(segment) => <>{ansiSegment(segment)}</>}
              </For>
            }
          >
            <LineList lines={lines}>{ansiSegment}</LineList>
          </Show>
        </code>
      </pre>
      <Show when={merged.follow && away()}>
        <IconButton
          class="culmen-terminal-output__jump"
          icon={arrowDownIcon}
          aria-label={merged.jumpLabel ?? t("terminalOutput.jump")}
          variant="outline"
          size="sm"
          onClick={() => {
            scrollToEnd(viewport);
            viewport.focus({ preventScroll: true });
          }}
        />
      </Show>
      <FoldButton lines={lines}>
        {lines.expanded()
          ? t("terminalOutput.showLess")
          : t("terminalOutput.showAll", { count: lines.total() })}
      </FoldButton>
    </figure>
  );
}
