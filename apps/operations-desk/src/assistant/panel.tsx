import "@culmen/css/approval-request.css";
import "@culmen/css/conversation.css";
import "@culmen/css/heading.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/prompt-input.css";
import "@culmen/css/suggestions.css";
import "@culmen/css/tool-call.css";
import "@culmen/css/undo-deadline.css";
import { ApprovalRequest } from "@culmen/solid/approval-request";
import { Conversation } from "@culmen/solid/conversation";
import { Heading } from "@culmen/solid/heading";
import { IconButton } from "@culmen/solid/icon-button";
import { Markdown } from "@culmen/solid/markdown";
import { Message } from "@culmen/solid/message";
import { PromptInput } from "@culmen/solid/prompt-input";
import { Suggestions } from "@culmen/solid/suggestions";
import { ToolCall } from "@culmen/solid/tool-call";
import { UndoDeadline } from "@culmen/solid/undo-deadline";
import { For, Show, useContext } from "solid-js";
import { DeskContext } from "../desk/context.ts";
import { holdMinutes } from "../desk/outbox.ts";
import { suggestions } from "./sample-agent.ts";

const toolNames: Record<string, string> = {
  showView: "Open a view",
  groupBy: "Group the orders",
  readRows: "Read the orders",
  editCells: "Suggest changes",
  emailCustomers: "Email customers",
};

export function AssistantPanel(props: { onClose: () => void }) {
  const { assistant, orders } = useContext(DeskContext);
  const send = (prompt: string) => void assistant.send(prompt);
  let panel!: HTMLElement;
  const decide = (allowed: boolean) => {
    assistant.approval()?.decide(allowed);
    panel.querySelector("textarea")?.focus();
  };
  return (
    <section
      ref={(element) => (panel = element)}
      class="assistant"
      aria-labelledby="assistant-title"
    >
      <header class="bar">
        <Heading class="grow" id="assistant-title" level={2} size="md">
          Assistant
        </Heading>
        <IconButton
          icon="close"
          size="sm"
          variant="ghost"
          aria-label="Close the assistant"
          onClick={props.onClose}
        />
      </header>
      <Conversation aria-label="Conversation with the assistant">
        <Message author="Assistant">
          I can find, arrange and change orders. You decide what is kept and what is sent.
        </Message>
        <For each={assistant.turns()} keyed={(turn) => turn.id}>
          {(turn) => (
            <>
              <Message from="user" author="You">
                {turn().prompt}
              </Message>
              <div class="response">
                <For each={turn().runs} keyed={(run) => run.id}>
                  {(run) => (
                    <>
                      <ToolCall tool={toolNames[run().tool] ?? run().tool} status={run().status}>
                        {run().input}
                      </ToolCall>
                      <Show when={run().emails}>
                        {(emails) => (
                          <UndoDeadline
                            aria-label="Emails of this request"
                            items={orders.emailsOf(emails())}
                            onUndo={(ids) => void orders.undoEmails(ids)}
                            onExtend={(ids) => void orders.holdEmails(ids)}
                          />
                        )}
                      </Show>
                    </>
                  )}
                </For>
                <Show when={turn().response}>
                  {(response) => (
                    <Message author="Assistant">
                      <Markdown>{response()}</Markdown>
                    </Message>
                  )}
                </Show>
              </div>
            </>
          )}
        </For>
        <Show when={assistant.approval()}>
          {(approval) => (
            <ApprovalRequest
              title={`${approval().title}?`}
              undo="possible"
              undoLabel={`The emails can be undone for ${holdMinutes} minutes, one by one or all at once.`}
              onApprove={() => decide(true)}
              onDeny={() => decide(false)}
            >
              <Markdown>
                {`To the customers of ${approval().orders.join(", ")}:\n\n> ${approval().message}`}
              </Markdown>
            </ApprovalRequest>
          )}
        </Show>
      </Conversation>
      <div class="composer">
        <Show when={assistant.turns().length === 0}>
          <Suggestions aria-label="Suggested prompts" items={suggestions} onSelect={send} />
        </Show>
        <PromptInput
          aria-label="Message the assistant"
          placeholder="Ask about the orders"
          streaming={assistant.isWorking()}
          onSubmit={send}
          onStop={assistant.stop}
        />
      </div>
    </section>
  );
}
