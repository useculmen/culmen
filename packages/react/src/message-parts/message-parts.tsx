"use client";

import {
  groupToolCalls,
  highlightCode,
  messagePartsMessages,
  readableJson,
  shownParts,
  sourcesIn,
  type CodeHighlighter,
  type DiagramLoader,
  type MathLoader,
  type MessageSection,
  type ToolCallPart,
} from "@culmen/core";
import type { MarkdownCode } from "@culmen/core/markdown";
import { memo } from "react";
import { classes } from "../classes.ts";
import { CodeBlock } from "../code-block/code-block.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { Reasoning } from "../reasoning/reasoning.tsx";
import { Sources } from "../sources/sources.tsx";
import { ToolCallGroup } from "../tool-call-group/tool-call-group.tsx";
import { ToolCall } from "../tool-call/tool-call.tsx";
import { sameProps, useKept, useKeptCallback, useKeptList } from "../use-kept.ts";
import { File, type FileProps } from "./file.tsx";
import type { MarkdownOptions, MessagePartsProps } from "./types.ts";

const KeptFile = memo(File);
const KeptSources = memo(Sources);

const Data = memo(function Data({
  label,
  text,
  highlight,
}: {
  label: string;
  text: string;
  highlight: CodeHighlighter | null;
}) {
  const { code, language } = readableJson(text);
  return (
    <CodeBlock
      wrap
      fileName={label}
      code={code}
      language={language ?? ""}
      foldAfter={12}
      highlight={highlight}
    />
  );
});

function Call({
  call: { tool, status, approval, input, output, error, files = [] },
  highlight,
  media,
  onOpen,
}: Omit<FileProps, "file"> & { call: ToolCallPart; highlight: CodeHighlighter | null }) {
  const { t } = useMessages(messagePartsMessages);
  const message = approval?.message;
  const hasBody = [message, input, output, error, files.length].some(Boolean);
  return (
    <ToolCall tool={tool} status={status}>
      {hasBody ? (
        <>
          {message && <p className="culmen-message-parts__text">{message}</p>}
          {input && <Data label={t("messageParts.input")} text={input} highlight={highlight} />}
          {output && <Data label={t("messageParts.output")} text={output} highlight={highlight} />}
          {files.map((file) => (
            <KeptFile key={file.id} file={file} media={media} onOpen={onOpen} />
          ))}
          {error && <p className="culmen-message-parts__error">{error}</p>}
        </>
      ) : undefined}
    </ToolCall>
  );
}

interface SectionProps
  extends MarkdownOptions, Omit<FileProps, "file">, Pick<MessagePartsProps, "toolCall"> {
  duration: number | undefined;
  section: MessageSection;
  plain: boolean;
  highlight: CodeHighlighter | null;
}

const drawCodeWith = (highlight: CodeHighlighter | null) => (block: MarkdownCode) => (
  <CodeBlock {...block} highlight={highlight} />
);

const Section = memo(function Section({
  section,
  plain,
  highlight,
  code,
  toolCall,
  duration,
  media,
  onOpen,
  ...options
}: SectionProps) {
  if (section.type === "file") return <File file={section} media={media} onOpen={onOpen} />;
  if (section.type === "tool-calls")
    return (
      <ToolCallGroup calls={section.calls} duration={duration}>
        {toolCall ??
          ((call) => <Call call={call} highlight={highlight} media={media} onOpen={onOpen} />)}
      </ToolCallGroup>
    );
  const { text, streaming } = section;
  if (section.type === "text" && plain) return <p className="culmen-message-parts__text">{text}</p>;
  const markdown = (
    <Markdown
      {...options}
      highlight={highlight}
      code={code ?? drawCodeWith(highlight)}
      streaming={streaming}
    >
      {text}
    </Markdown>
  );
  return section.type === "text" ? (
    markdown
  ) : (
    <Reasoning streaming={streaming}>{markdown}</Reasoning>
  );
}, sameProps);

export function MessageParts({
  parts,
  plain = false,
  highlight = highlightCode,
  mention,
  citation,
  code,
  math,
  diagram,
  toolCall,
  toolCallDuration,
  media,
  onOpenFile,
  className,
  ...rest
}: MessagePartsProps) {
  const sections = useKeptList(groupToolCalls(shownParts(parts)));
  const sources = useKept(sourcesIn(parts));
  const loadMath = useKeptCallback<MathLoader>(() => math!());
  const loadDiagram = useKeptCallback<DiagramLoader>(() => diagram!());
  const openFile = useKeptCallback((id: string) => onOpenFile?.(id));
  if (sections.length === 0 && sources.length === 0) return null;
  return (
    <div {...rest} className={classes("culmen-message-parts", className)}>
      {sections.map((section) => (
        <Section
          key={`${section.type}:${section.id}`}
          section={section}
          plain={plain}
          highlight={highlight}
          mention={mention}
          citation={citation}
          code={code}
          math={math && loadMath}
          diagram={diagram && loadDiagram}
          toolCall={section.type === "tool-calls" ? toolCall : undefined}
          duration={section.type === "tool-calls" ? toolCallDuration?.(section.calls) : undefined}
          media={media}
          onOpen={onOpenFile && openFile}
        />
      ))}
      {sources.length > 0 && <KeptSources sources={sources} />}
    </div>
  );
}
