import "@culmen/css/button.css";
import "@culmen/css/conversation.css";
import "@culmen/css/generative-markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/prompt-input.css";
import "@culmen/css/stack.css";
import "@culmen/css/suggestions.css";
import "@culmen/css/text.css";
import { readA2uiData, writeA2uiData } from "@culmen/core/adapters/a2ui";
import { sourcesIn, viewComponents, type ViewComponents } from "@culmen/core/engines/views";
import { Button } from "@culmen/solid/button";
import { Conversation } from "@culmen/solid/conversation";
import { GenerativeMarkdown } from "@culmen/solid/generative-markdown";
import { Message } from "@culmen/solid/message";
import { PromptInput } from "@culmen/solid/prompt-input";
import { Stack } from "@culmen/solid/stack";
import { Suggestions } from "@culmen/solid/suggestions";
import { Text } from "@culmen/solid/text";
import { createMemo, For, Show, useContext } from "solid-js";
import type { Turn } from "../studio/questions.ts";
import type { Run } from "../studio/run.ts";
import { questions } from "../studio/sample-answers.ts";
import { StudioContext } from "../studio/studio.ts";
import { catalog } from "./catalog.ts";
import { sourceData, sourceNames } from "./sources.ts";

function Answer(props: {
  turn: Turn;
  runs: readonly Run[];
  days: number;
  onKeep: (components: ViewComponents) => void;
}) {
  const { setValues } = useContext(StudioContext).questions;
  const data = () =>
    Object.entries(sourceData(props.runs, props.days, props.turn.values)).reduce(
      (all, [path, value]) => writeA2uiData(all, path, value),
      props.turn.values,
    );
  const components = createMemo(() =>
    props.turn.isStreaming || props.turn.note
      ? undefined
      : viewComponents(props.turn.answer, catalog),
  );
  const kept = () => {
    const found = components();
    return found && sourcesIn(found, sourceNames).length > 0 ? found : undefined;
  };
  return (
    <Message author="Assistant" streaming={props.turn.isStreaming}>
      <GenerativeMarkdown
        streaming={props.turn.isStreaming}
        catalog={catalog}
        data={data()}
        onDataChange={(next, _, path) =>
          setValues(
            props.turn.id,
            writeA2uiData(props.turn.values, path, readA2uiData(next, path) ?? null),
          )
        }
      >
        {props.turn.answer}
      </GenerativeMarkdown>
      <Show when={props.turn.note}>
        {(note) => (
          <Text size="sm" tone="muted">
            {note()}
          </Text>
        )}
      </Show>
      <Show when={kept()}>
        {(found) => (
          <Stack align="start">
            <Button variant="outline" onClick={() => props.onKeep(found())}>
              {props.turn.changing ? "Use this version" : "Keep in the results"}
            </Button>
          </Stack>
        )}
      </Show>
    </Message>
  );
}

export function Ask(props: {
  runs: readonly Run[];
  days: number;
  onKeep: (turn: Turn, components: ViewComponents) => void;
  fieldRef: (element: HTMLTextAreaElement) => void;
}) {
  const { turns, ask, stop, isStreaming, changing, setChangingId } =
    useContext(StudioContext).questions;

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
                <Answer
                  turn={turn()}
                  runs={props.runs}
                  days={props.days}
                  onKeep={(components) => props.onKeep(turn(), components)}
                />
              </>
            )}
          </For>
        </Conversation>
      </Show>
      <Show
        when={changing()}
        fallback={
          <Suggestions
            aria-label="Suggested questions"
            items={[...questions]}
            onSelect={(question) => void ask(question)}
          />
        }
      >
        {(view) => (
          <Stack direction="row" align="center" gap="2" wrap>
            <Text size="sm">{`You are changing “${view().title}”.`}</Text>
            <Button size="sm" variant="ghost" onClick={() => setChangingId()}>
              Cancel
            </Button>
          </Stack>
        )}
      </Show>
      <PromptInput
        ref={props.fieldRef}
        aria-label="Ask about the results"
        placeholder={
          changing() ? "Say what to change, such as “Draw it as a line”" : "Ask about the results"
        }
        streaming={isStreaming()}
        onSubmit={(question) => void ask(question)}
        onStop={stop}
      />
    </section>
  );
}
