import "@culmen/css/attachments.css";
import "@culmen/css/prompt-editor.css";
import "@culmen/css/typing-indicator.css";
import type { Attachment } from "@culmen/core";
import { PromptEditor } from "@culmen/react/prompt-editor";
import { TypingIndicator } from "@culmen/react/typing-indicator";
import { useMemo, useState } from "react";
import type { Spot } from "../chat/chat.ts";
import { spotKey, type Draft } from "../chat/store.ts";
import { useChat, useChatState } from "../chat/use-chat.ts";

const nobody: readonly string[] = [];
const noFiles: readonly Attachment[] = [];

let attached = 0;

const attachmentOf = (file: File): Attachment => {
  attached += 1;
  const { name, size, type } = file;
  const isPicture = type.startsWith("image/");
  return { id: `file-${attached}`, name, size, type, ...(isPicture && { preview: file }) };
};

export function Composer(props: { at: Spot; label: string; onSent: (id: string) => void }) {
  const chat = useChat();
  const key = spotKey(props.at);
  const typing = useChatState((state) => state.typing[key] ?? nobody);
  const people = useChatState((state) => state.people);
  const me = useChatState((state) => state.me);
  const [files, setFiles] = useState(() => chat.drafts.get(key)?.files ?? noFiles);
  const keep = (next: Partial<Draft>) =>
    chat.drafts.set(key, { ...(chat.drafts.get(key) ?? { value: [], files: noFiles }), ...next });
  const changeFiles = (next: readonly Attachment[]) => {
    setFiles(next);
    keep({ files: next });
  };
  const mentions = useMemo(
    () =>
      [...people.values()]
        .filter(({ id }) => id !== me)
        .map(({ id, name }) => ({ value: id, label: name })),
    [people, me],
  );
  return (
    <div className="composer">
      <TypingIndicator names={typing.flatMap((id) => people.get(id)?.name ?? [])} />
      <PromptEditor
        aria-label={props.label}
        placeholder={props.label}
        defaultValue={chat.drafts.get(key)?.value}
        onValueChange={(value) => keep({ value })}
        mentions={mentions}
        formatting
        emoji
        attachments={files}
        onAttach={(added) => changeFiles([...files, ...added.map(attachmentOf)])}
        onRemoveAttachment={(id) => changeFiles(files.filter((file) => file.id !== id))}
        onSubmit={(_value, text) => {
          chat.drafts.delete(key);
          props.onSent(chat.send(props.at, { text, files }));
          setFiles(noFiles);
        }}
      />
    </div>
  );
}
