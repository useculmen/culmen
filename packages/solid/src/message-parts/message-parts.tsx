import { createMemo, createSignal, For, Match, merge, omit, Show, Switch } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  allowedMediaUrl,
  groupToolCalls,
  highlightCode,
  holdsMedia,
  keepEqualItems,
  mediaSize,
  messagePartsMessages,
  readableJson,
  safeUrl,
  shownParts,
  sourcesIn,
  type CodeHighlighter,
  type MediaPolicy,
  type MessageFile,
  type MessagePart,
  type MessageSection,
  type ToolCallPart,
} from "@culmen/core";
import { AudioClip } from "../audio-clip/audio-clip.tsx";
import { CodeBlock } from "../code-block/code-block.tsx";
import { FilePreview } from "../file-preview/file-preview.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Markdown, type MarkdownProps } from "../markdown/markdown.tsx";
import { Reasoning } from "../reasoning/reasoning.tsx";
import { Sources } from "../sources/sources.tsx";
import { ToolCall } from "../tool-call/tool-call.tsx";
import { ToolCallGroup } from "../tool-call-group/tool-call-group.tsx";

type MarkdownOptions = Pick<
  MarkdownProps,
  "highlight" | "mention" | "citation" | "code" | "math" | "diagram"
>;

export type { ToolCallPart };

export interface MessagePartsProps
  extends MarkdownOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  parts: readonly MessagePart[];
  plain?: boolean | undefined;
  toolCall?: ((call: () => ToolCallPart) => JSX.Element) | undefined;
  toolCallDuration?: ((calls: readonly ToolCallPart[]) => number | undefined) | undefined;
  media?: MediaPolicy | undefined;
  onOpenFile?: ((id: string) => void) | undefined;
}

interface FileProps {
  file: MessageFile;
  media: MediaPolicy | undefined;
  onOpen: ((id: string) => void) | undefined;
}

function File(props: FileProps) {
  const { t } = useMessages(messagePartsMessages);
  const [broken, setBroken] = createSignal<string>();
  const url = createMemo(() => safeUrl(props.file.url));
  const name = () => props.file.name ?? t(`messageParts.${props.file.kind}`);
  const shown = createMemo(() => {
    const { kind } = props.file;
    const address = url();
    if (!address || kind === "document") return undefined;
    return holdsMedia(address, kind) ? address : allowedMediaUrl(address, kind, props.media);
  });
  const picture = () => (props.file.kind === "image" && shown() !== broken() ? shown() : undefined);
  const size = createMemo(() => mediaSize(props.file));
  const room = () => {
    const known = size();
    return (
      known && {
        "--media-width": `${known.width}px`,
        "--media-ratio": `${known.width / known.height}`,
      }
    );
  };
  const image = (src: () => string, alt: () => string) => (
    <img
      class="culmen-message-parts__image"
      width={size()?.width}
      height={size()?.height}
      style={room()}
      loading={size() && "lazy"}
      src={src()}
      alt={alt()}
      onError={() => setBroken(shown())}
    />
  );
  const row = () => (
    <>
      <FilePreview fileName={props.file.name ?? ""} />
      <span class="culmen-message-parts__name">{name()}</span>
    </>
  );
  return (
    <Switch
      fallback={
        <Show when={url()} fallback={<span class="culmen-message-parts__file">{row()}</span>}>
          {(href) => (
            <Show
              when={props.onOpen}
              fallback={
                <a
                  class="culmen-message-parts__file"
                  href={href()}
                  target="_blank"
                  rel="noreferrer"
                  download={href().startsWith("data:") ? name() : undefined}
                >
                  {row()}
                </a>
              }
            >
              <button
                class="culmen-message-parts__file"
                type="button"
                onClick={() => props.onOpen?.(props.file.id)}
              >
                {row()}
              </button>
            </Show>
          )}
        </Show>
      }
    >
      <Match when={picture()}>
        {(src) => (
          <Show when={props.onOpen} fallback={image(src, name)}>
            <button
              class="culmen-message-parts__open"
              type="button"
              aria-label={t("messageParts.open", { name: name() })}
              onClick={() => props.onOpen?.(props.file.id)}
            >
              {image(src, () => "")}
            </button>
          </Show>
        )}
      </Match>
      <Match when={props.file.kind === "audio" && shown()}>
        {(src) => <AudioClip aria-label={name()} src={src()} />}
      </Match>
      <Match when={props.file.kind === "video" && shown()}>
        {(src) => (
          <video
            class="culmen-message-parts__video"
            width={size()?.width}
            height={size()?.height}
            style={room()}
            aria-label={name()}
            src={src()}
            controls
            preload="metadata"
          />
        )}
      </Match>
    </Switch>
  );
}

interface CallProps {
  call: ToolCallPart;
  highlight: CodeHighlighter | null;
  media: MediaPolicy | undefined;
  onOpenFile: MessagePartsProps["onOpenFile"];
}

function Call(props: CallProps) {
  const { t } = useMessages(messagePartsMessages);
  const block = (label: () => string, text: () => string) => {
    const shown = createMemo(() => readableJson(text()));
    return (
      <CodeBlock
        wrap
        fileName={label()}
        code={shown().code}
        language={shown().language ?? ""}
        foldAfter={12}
        highlight={props.highlight}
      />
    );
  };
  const hasBody = () =>
    Boolean(
      props.call.approval?.message ||
      props.call.input ||
      props.call.output ||
      props.call.error ||
      props.call.files?.length,
    );
  return (
    <ToolCall tool={props.call.tool} status={props.call.status}>
      <Show when={hasBody()}>
        <Show when={props.call.approval?.message}>
          {(message) => <p class="culmen-message-parts__text">{message()}</p>}
        </Show>
        <Show when={props.call.input}>
          {(input) => block(() => t("messageParts.input"), input)}
        </Show>
        <Show when={props.call.output}>
          {(output) => block(() => t("messageParts.output"), output)}
        </Show>
        <For each={props.call.files ?? []} keyed={(file) => file.id}>
          {(file) => <File file={file()} media={props.media} onOpen={props.onOpenFile} />}
        </For>
        <Show when={props.call.error}>
          {(error) => <p class="culmen-message-parts__error">{error()}</p>}
        </Show>
      </Show>
    </ToolCall>
  );
}

const only = <T extends MessageSection["type"]>(section: MessageSection, type: T) =>
  section.type === type ? (section as Extract<MessageSection, { type: T }>) : undefined;

export function MessageParts(props: MessagePartsProps) {
  const merged = merge({ plain: false, highlight: highlightCode } as const, props);
  const rest = omit(
    merged,
    "plain",
    "parts",
    "highlight",
    "mention",
    "citation",
    "code",
    "math",
    "diagram",
    "toolCall",
    "toolCallDuration",
    "media",
    "onOpenFile",
    "class",
  );
  const parts = createMemo<readonly MessagePart[]>((before) =>
    keepEqualItems(before, merged.parts),
  );
  const shown = createMemo(() => groupToolCalls(shownParts(parts())));
  const sources = createMemo(() => sourcesIn(parts()));
  const markdown = (part: () => { text: string; streaming: boolean }) => (
    <Markdown
      streaming={part().streaming}
      mention={merged.mention}
      citation={merged.citation}
      code={merged.code ?? ((block) => <CodeBlock {...block} highlight={merged.highlight} />)}
      highlight={merged.highlight}
      math={merged.math}
      diagram={merged.diagram}
    >
      {part().text}
    </Markdown>
  );
  return (
    <Show when={shown().length > 0 || sources().length > 0}>
      <div {...rest} class={["culmen-message-parts", merged.class]}>
        <For each={shown()} keyed={(part) => `${part.type}:${part.id}`}>
          {(part) => (
            <Switch>
              <Match when={only(part(), "text")}>
                {(text) => (
                  <Show when={merged.plain} fallback={markdown(text)}>
                    <p class="culmen-message-parts__text">{text().text}</p>
                  </Show>
                )}
              </Match>
              <Match when={only(part(), "reasoning")}>
                {(thought) => (
                  <Reasoning streaming={thought().streaming}>{markdown(thought)}</Reasoning>
                )}
              </Match>
              <Match when={only(part(), "file")}>
                {(file) => <File file={file()} media={merged.media} onOpen={merged.onOpenFile} />}
              </Match>
              <Match when={only(part(), "tool-calls")}>
                {(run) => (
                  <ToolCallGroup
                    calls={run().calls}
                    duration={merged.toolCallDuration?.(run().calls)}
                  >
                    {(call) => (
                      <Show
                        when={merged.toolCall}
                        fallback={
                          <Call
                            call={call()}
                            highlight={merged.highlight}
                            media={merged.media}
                            onOpenFile={merged.onOpenFile}
                          />
                        }
                      >
                        {merged.toolCall?.(call)}
                      </Show>
                    )}
                  </ToolCallGroup>
                )}
              </Match>
            </Switch>
          )}
        </For>
        <Show when={sources().length > 0}>
          <Sources sources={sources()} />
        </Show>
      </div>
    </Show>
  );
}
