import "@culmen/css/conversation.css";
import "@culmen/css/response-compare.css";
import { Conversation } from "@culmen/solid/conversation";
import { Message } from "@culmen/solid/message";
import { ResponseCompare } from "@culmen/solid/response-compare";
import { For, Show, useContext } from "solid-js";
import { modelName } from "../models/models.ts";
import { AnswerContent } from "./answer.tsx";
import { shownVersion, turnsOf, type Chat, type Turn } from "./chat.ts";
import { Prompt } from "./prompt.tsx";
import { ChatsContext } from "./store.ts";

function TurnView(props: { chat: Chat; turn: Turn }) {
  const chats = useContext(ChatsContext);
  const version = () => shownVersion(props.turn);
  const askAgain = (text: string) => chats.askAgain(props.chat.id, props.turn.id, text);
  return (
    <>
      <Prompt
        turn={props.turn}
        onAskAgain={askAgain}
        onShowVersion={(shown) => chats.showVersion(props.chat.id, props.turn.id, shown)}
      />
      <Show
        when={version().answers.length > 1}
        fallback={
          <Show when={version().answers[0]}>
            {(answer) => (
              <Message author={modelName(answer().model)} streaming={answer().status === "running"}>
                <AnswerContent
                  answer={answer()}
                  onRetry={() => askAgain(version().prompt)}
                  onRate={(rating) => chats.rate(props.chat.id, answer().id, rating)}
                />
              </Message>
            )}
          </Show>
        }
      >
        <ResponseCompare
          aria-label={`Responses to: ${version().prompt}`}
          responses={version().answers.map((answer) => ({
            id: answer.id,
            label: modelName(answer.model),
          }))}
          primary={version().used}
          onPrimaryChange={(used) => chats.use(props.chat.id, props.turn.id, used)}
        >
          {(response) => (
            <Show when={version().answers.find(({ id }) => id === response().id)}>
              {(answer) => (
                <AnswerContent
                  answer={answer()}
                  onRate={(rating) => chats.rate(props.chat.id, answer().id, rating)}
                />
              )}
            </Show>
          )}
        </ResponseCompare>
      </Show>
    </>
  );
}

export function ChatConversation(props: { chat: Chat }) {
  return (
    <Conversation class="conversation" aria-label={props.chat.title}>
      <For each={turnsOf(props.chat)} keyed={(turn) => turn.id}>
        {(turn) => <TurnView chat={props.chat} turn={turn()} />}
      </For>
    </Conversation>
  );
}
