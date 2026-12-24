import "@culmen/css/button.css";
import "@culmen/css/chart.css";
import "@culmen/css/conversation.css";
import "@culmen/css/generative-markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/prompt-input.css";
import "@culmen/css/stack.css";
import "@culmen/css/suggestions.css";
import "@culmen/css/table.css";
import "@culmen/css/text.css";
import { Conversation } from "@culmen/solid/conversation";
import { GenerativeMarkdown } from "@culmen/solid/generative-markdown";
import { Message } from "@culmen/solid/message";
import { PromptInput } from "@culmen/solid/prompt-input";
import { Suggestions } from "@culmen/solid/suggestions";
import { Text } from "@culmen/solid/text";
import { For, Show, useContext } from "solid-js";
import { questions } from "../studio/sample-answers.ts";
import { StudioContext } from "../studio/studio.ts";
import { isTileKind, type TileKind } from "./tiles.ts";

export function Ask(props: { onPin: (kind: TileKind) => void }) {
  const { turns, ask, stop, isStreaming } = useContext(StudioContext).questions;

  return (
    <section class="ask" aria-label="Ask about the results">
      <Show when={turns().length > 0}>
        <Conversation class="answers" aria-label="Questions about the results">
          <For each={turns()} keyed={(turn) => turn.id}>
            {(turn) => (
              <>
                <Message from="user" author="You">
                  {turn().question}
                </Message>
                <Message author="Assistant" streaming={turn().isStreaming}>
                  <GenerativeMarkdown
                    streaming={turn().isStreaming}
                    onMessage={(message) => {
                      if (!("action" in message) || message.action.name !== "pin") return;
                      const { tile } = message.action.context;
                      if (isTileKind(tile)) props.onPin(tile);
                    }}
                  >
                    {turn().answer}
                  </GenerativeMarkdown>
                  <Show when={turn().note}>
                    {(note) => (
                      <Text size="sm" tone="muted">
                        {note()}
                      </Text>
                    )}
                  </Show>
                </Message>
              </>
            )}
          </For>
        </Conversation>
      </Show>
      <Suggestions
        aria-label="Suggested questions"
        items={[...questions]}
        onSelect={(question) => void ask(question)}
      />
      <PromptInput
        aria-label="Ask about the results"
        placeholder="Ask about the results"
        streaming={isStreaming()}
        onSubmit={(question) => void ask(question)}
        onStop={stop}
      />
    </section>
  );
}
