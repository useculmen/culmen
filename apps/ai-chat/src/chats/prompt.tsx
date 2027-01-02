import "@culmen/css/attachments.css";
import "@culmen/css/button.css";
import "@culmen/css/message.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/message-versions.css";
import "@culmen/css/text-area.css";
import { editIcon } from "@culmen/icons";
import { Attachments } from "@culmen/solid/attachments";
import { Button } from "@culmen/solid/button";
import { Message } from "@culmen/solid/message";
import { MessageActions } from "@culmen/solid/message-actions";
import { MessageVersions } from "@culmen/solid/message-versions";
import { TextArea } from "@culmen/solid/text-area";
import { createSignal, flush, Show } from "solid-js";
import { shownVersion, type Turn } from "./chat.ts";

export function Prompt(props: {
  turn: Turn;
  onAskAgain: (text: string) => void;
  onShowVersion: (version: number) => void;
}) {
  const [draft, setDraft] = createSignal<string | null>(null);
  let root!: HTMLDivElement;
  const version = () => shownVersion(props.turn);

  const edit = () => {
    setDraft(version().prompt);
    flush();
    root.querySelector("textarea")?.focus();
  };
  const close = () => {
    setDraft(null);
    flush();
    root.querySelector<HTMLElement>("button")?.focus();
  };
  const send = () => {
    const text = draft()?.trim();
    if (!text) return;
    close();
    props.onAskAgain(text);
  };

  return (
    <div class="prompt" ref={(element) => (root = element)}>
      <Show
        when={draft() !== null}
        fallback={
          <>
            <Message from="user" author="You">
              {version().prompt}
            </Message>
            <Show when={version().files.length > 0}>
              <Attachments attachments={version().files} label="Files in your prompt" />
            </Show>
            <div class="prompt-actions">
              <MessageActions
                aria-label="Actions for your prompt"
                copyText={version().prompt}
                onRetry={() => props.onAskAgain(version().prompt)}
                retryLabel="Ask again"
                actions={[{ icon: editIcon, label: "Edit", onSelect: edit }]}
              />
              <Show when={props.turn.versions.length > 1}>
                <MessageVersions
                  value={props.turn.shown + 1}
                  total={props.turn.versions.length}
                  onValueChange={(value) => props.onShowVersion(value - 1)}
                />
              </Show>
            </div>
          </>
        }
      >
        <form
          class="prompt-form"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !event.isComposing && event.keyCode !== 229) close();
          }}
        >
          <TextArea
            label="Edit your prompt"
            grow
            submitShortcut="mod+enter"
            value={draft() ?? ""}
            onValueChange={setDraft}
          />
          <div class="prompt-actions">
            <Button variant="ghost" size="sm" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!draft()?.trim()}>
              Send again
            </Button>
          </div>
        </form>
      </Show>
    </div>
  );
}
