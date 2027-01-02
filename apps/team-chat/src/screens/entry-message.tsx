import "@culmen/css/approval-request.css";
import "@culmen/css/avatar.css";
import "@culmen/css/code-block.css";
import "@culmen/css/hover-card.css";
import "@culmen/css/link-preview.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/prompt-editor.css";
import "@culmen/css/reactions.css";
import { promptFromText } from "@culmen/core";
import type { MarkdownMention } from "@culmen/core/markdown";
import { bookmarkIcon, bookmarkOffIcon, editIcon, threadIcon } from "@culmen/icons";
import { ApprovalRequest } from "@culmen/react/approval-request";
import { Attachments } from "@culmen/react/attachments";
import { Avatar } from "@culmen/react/avatar";
import { Button } from "@culmen/react/button";
import { HoverCard } from "@culmen/react/hover-card";
import { LinkPreview } from "@culmen/react/link-preview";
import { Markdown } from "@culmen/react/markdown";
import { Message } from "@culmen/react/message";
import { MessageActions } from "@culmen/react/message-actions";
import { PromptEditor } from "@culmen/react/prompt-editor";
import { Reactions } from "@culmen/react/reactions";
import { memo, useEffect, useRef, useState } from "react";
import { continues, withNames, type Entry, type Request, type Spot } from "../chat/chat.ts";
import { useChat, useChatState, useLinkTo, usePerson, useWhere } from "../chat/use-chat.ts";
import { focusOn, isFocusLost } from "../focus.ts";

function Mention({ id, label }: MarkdownMention) {
  const { name, presence } = usePerson(id);
  const place = useChatState(({ places }) => places.find((each) => each.id === `with-${id}`));
  const linkTo = useLinkTo();
  if (!place) return <strong>{label}</strong>;
  return (
    <HoverCard.Root>
      <HoverCard.Trigger className="culmen-markdown__mention" {...linkTo({ place: place.id })}>
        {label}
      </HoverCard.Trigger>
      <HoverCard.Content>
        <span className="person">
          <Avatar name={name} presence={presence} size="sm" /> {name}
        </span>
      </HoverCard.Content>
    </HoverCard.Root>
  );
}

const mention = (props: MarkdownMention) => <Mention {...props} />;

function Asked(props: { at: Spot; id: string; request: Request }) {
  const chat = useChat();
  const { title, action, answer, sending } = props.request;
  const { name } = usePerson(answer?.by ?? "");
  const result = useRef<HTMLParagraphElement>(null);
  const wasPressed = useRef(false);
  const hasAnswer = answer !== undefined;
  useEffect(() => {
    if (hasAnswer && wasPressed.current && isFocusLost()) focusOn(result.current);
  }, [hasAnswer]);
  if (answer)
    return (
      <p ref={result} className="answer" tabIndex={-1}>
        {name} {answer.allowed ? "allowed" : "denied"} this: {title}
      </p>
    );
  const send = (allowed: boolean) => {
    wasPressed.current = true;
    void chat.answer(props.at, props.id, allowed);
  };
  return (
    <ApprovalRequest
      className="asked"
      title={title}
      action={action}
      status={sending ? (sending.failed ? "failed" : "sending") : "open"}
      decision={sending && (sending.allowed ? "approve" : "deny")}
      onApprove={() => send(true)}
      onDeny={() => send(false)}
      onRetry={() => sending && send(sending.allowed)}
    />
  );
}

const editKey = ({ id }: Entry) => `edit ${id}`;

function Editing(props: { at: Spot; entry: Entry; onDone: () => void }) {
  const chat = useChat();
  const { at, entry, onDone } = props;
  const key = editKey(entry);
  const field = useRef<HTMLDivElement>(null);
  const prompt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (chat.drafts.has(key)) return;
    chat.drafts.set(key, { value: promptFromText(entry.text), files: [] });
    prompt.current?.focus();
  }, [chat, key, entry.text]);
  const close = () => {
    chat.drafts.delete(key);
    focusOn(field.current?.closest<HTMLElement>("[data-key]") ?? null);
    onDone();
  };
  return (
    <div
      ref={field}
      className="editing"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing)
          return;
        if (event.keyCode === 229) return;
        event.stopPropagation();
        close();
      }}
    >
      <PromptEditor
        ref={prompt}
        aria-label="Edit your message"
        defaultValue={chat.drafts.get(key)?.value ?? promptFromText(entry.text)}
        onValueChange={(value) => chat.drafts.set(key, { value, files: [] })}
        submitLabel="Save"
        onSubmit={(_value, text) => {
          chat.edit(at, entry, text);
          close();
        }}
      />
      <Button size="sm" variant="ghost" onClick={close}>
        Cancel
      </Button>
    </div>
  );
}

export const EntryMessage = memo(function EntryMessage(props: {
  place: string;
  thread?: string | undefined;
  entry: Entry;
  before: Entry | undefined;
  canOpenThread?: boolean;
}) {
  const { entry, before, place, thread, canOpenThread = false } = props;
  const chat = useChat();
  const [, go] = useWhere();
  const onOpenThread =
    canOpenThread && !entry.status ? () => go({ place, thread: entry.id }) : undefined;
  const { name, presence } = usePerson(entry.author);
  const isMine = useChatState(({ me }) => me === entry.author);
  const isSaved = useChatState(({ saved }) => saved.some((found) => found.entry.id === entry.id));
  const [isEditing, setEditing] = useState(() => chat.drafts.has(editKey(entry)));
  const at: Spot = { place, thread };
  return (
    <Message
      from="person"
      author={name}
      avatar={<Avatar name={name} presence={presence} size="md" />}
      time={entry.time}
      edited={entry.edited}
      continued={continues(entry, before)}
      replies={onOpenThread && entry.replies?.length}
      onOpenReplies={onOpenThread}
      status={entry.status}
      onRetry={() => chat.sendAgain(at, entry)}
    >
      {isEditing ? (
        <Editing at={at} entry={entry} onDone={() => setEditing(false)} />
      ) : (
        <Markdown mention={mention}>{entry.text}</Markdown>
      )}
      {entry.files && entry.files.length > 0 && <Attachments attachments={entry.files} />}
      {entry.link && <LinkPreview {...entry.link} />}
      {entry.request && <Asked at={at} id={entry.id} request={entry.request} />}
      <Reactions
        reactions={entry.reactions ?? []}
        anyEmoji
        onReact={(change) => chat.react(at, entry.id, change)}
      />
      <MessageActions
        aria-label={`Actions for the message from ${name}`}
        copyText={withNames(entry.text)}
        actions={[
          ...(onOpenThread
            ? [{ icon: threadIcon, label: "Reply in a thread", onSelect: onOpenThread }]
            : []),
          {
            icon: isSaved ? bookmarkOffIcon : bookmarkIcon,
            label: isSaved ? "Remove from saved" : "Save",
            onSelect: () => chat.save(at, entry, !isSaved),
          },
          ...(isMine && !entry.status
            ? [{ icon: editIcon, label: "Edit", onSelect: () => setEditing(true) }]
            : []),
        ]}
      />
    </Message>
  );
});
