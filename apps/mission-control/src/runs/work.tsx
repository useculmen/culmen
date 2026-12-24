import "@culmen/css/diff-view.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/tool-call.css";
import { createPatch, type MessagePart } from "@culmen/core";
import type { RunState } from "@culmen/core/engines/runs";
import { DiffView } from "@culmen/solid/diff-view";
import { Markdown } from "@culmen/solid/markdown";
import { Message } from "@culmen/solid/message";
import { ToolCall } from "@culmen/solid/tool-call";
import { For, Match, Show, Switch } from "solid-js";

const asText = (part: MessagePart) => (part.type === "text" ? part : undefined);
const asToolCall = (part: MessagePart) => (part.type === "tool-call" ? part : undefined);

export function Work(props: { run: RunState }) {
  return (
    <div class="work">
      <For each={props.run.messages} keyed={(message) => message.id}>
        {(message) => (
          <Message
            from={message().from}
            author={message().from === "user" ? "You" : (props.run.agentId ?? "Agent")}
          >
            <For each={message().parts} keyed={(part) => part.id}>
              {(part) => (
                <Switch>
                  <Match when={asText(part())}>
                    {(text) => <Markdown streaming={text().streaming}>{text().text}</Markdown>}
                  </Match>
                  <Match when={asToolCall(part())}>
                    {(call) => (
                      <ToolCall tool={call().tool} status={call().status}>
                        {[call().input, call().output].filter(Boolean).join("\n")}
                      </ToolCall>
                    )}
                  </Match>
                </Switch>
              )}
            </For>
          </Message>
        )}
      </For>
      <For each={props.run.artifacts} keyed={(artifact) => `${artifact.id}/${artifact.version}`}>
        {(artifact) => (
          <Show when={artifact().change}>
            {(change) => (
              <DiffView
                fileName={artifact().title}
                patch={createPatch(change().oldText ?? "", change().newText)}
              />
            )}
          </Show>
        )}
      </For>
    </div>
  );
}
