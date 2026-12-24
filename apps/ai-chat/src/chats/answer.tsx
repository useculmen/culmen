import "@culmen/css/alert.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/reasoning.css";
import "@culmen/css/shimmer.css";
import "@culmen/css/sources.css";
import "@culmen/css/text.css";
import "@culmen/css/tool-call.css";
import type { MessagePart } from "@culmen/core";
import { Markdown } from "@culmen/solid/markdown";
import { MessageActions } from "@culmen/solid/message-actions";
import { Reasoning } from "@culmen/solid/reasoning";
import { Shimmer } from "@culmen/solid/shimmer";
import { Sources } from "@culmen/solid/sources";
import { Text } from "@culmen/solid/text";
import { ToolCall } from "@culmen/solid/tool-call";
import { For, Match, Show, Switch } from "solid-js";
import { modelName } from "../models/models.ts";
import { textOf, type Answer } from "./chat.ts";

type PartOf<Type extends MessagePart["type"]> = Extract<MessagePart, { type: Type }>;

const only =
  <Type extends MessagePart["type"]>(type: Type) =>
  (part: MessagePart) =>
    part.type === type ? (part as PartOf<Type>) : undefined;

const asText = only("text");
const asReasoning = only("reasoning");
const asToolCall = only("tool-call");

export function AnswerContent(props: {
  answer: Answer;
  onRetry?: () => void;
  onRate: (rating: Answer["rating"]) => void;
}) {
  const sources = () => props.answer.parts.filter((part) => part.type === "source");
  const isRunning = () => props.answer.status === "running";
  return (
    <div class="answer">
      <For each={props.answer.parts} keyed={(part) => part.id}>
        {(part) => (
          <Switch>
            <Match when={asText(part())}>
              {(text) => <Markdown streaming={text().streaming}>{text().text}</Markdown>}
            </Match>
            <Match when={asReasoning(part())}>
              {(reasoning) => (
                <Reasoning streaming={reasoning().streaming}>{reasoning().text}</Reasoning>
              )}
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
      <Show when={sources().length > 0}>
        <Sources sources={sources()} />
      </Show>
      <Switch>
        <Match when={isRunning() && props.answer.parts.length === 0}>
          <Shimmer>Thinking</Shimmer>
        </Match>
        <Match when={props.answer.status === "stopped"}>
          <Text tone="muted" size="sm">
            This response was stopped.
          </Text>
        </Match>
        <Match when={props.answer.status === "failed"}>
          <Text tone="danger" size="sm">
            The model did not respond. Try again.
          </Text>
        </Match>
      </Switch>
      <Show when={!isRunning()}>
        <MessageActions
          aria-label={`Actions for the response from ${modelName(props.answer.model)}`}
          copyText={textOf(props.answer.parts)}
          liked={props.answer.rating === "like"}
          disliked={props.answer.rating === "dislike"}
          onFeedback={props.onRate}
          onRetry={props.onRetry}
        />
      </Show>
    </div>
  );
}
