import "@culmen/css/approval-request.css";
import "@culmen/css/button.css";
import "@culmen/css/code-block.css";
import "@culmen/css/conversation.css";
import "@culmen/css/heading.css";
import "@culmen/css/live-region.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/prompt-input.css";
import "@culmen/css/stack.css";
import "@culmen/css/suggestions.css";
import "@culmen/css/text.css";
import "@culmen/css/tool-call.css";
import { ApprovalRequest } from "@culmen/react/approval-request";
import { Button } from "@culmen/react/button";
import { Conversation } from "@culmen/react/conversation";
import { Heading } from "@culmen/react/heading";
import { LiveRegion } from "@culmen/react/live-region";
import { Markdown } from "@culmen/react/markdown";
import { Message } from "@culmen/react/message";
import { PromptInput } from "@culmen/react/prompt-input";
import { Stack } from "@culmen/react/stack";
import { Suggestions } from "@culmen/react/suggestions";
import { Text } from "@culmen/react/text";
import { ToolCall } from "@culmen/react/tool-call";
import { createFileRoute } from "@tanstack/react-router";
import { useRef } from "react";
import { longestQuestion } from "../help/assistant.functions.ts";
import { useAssistant, type Turn } from "../help/assistant.tsx";
import { textOf } from "../help/text.ts";
import { PageLink } from "../links.tsx";

export const Route = createFileRoute("/ask")({
  validateSearch: ({ prompt }): { prompt?: string | undefined } => ({
    prompt: textOf(prompt) || undefined,
  }),
  head: () => ({ meta: [{ title: "Ask · Help center" }] }),
  component: Ask,
});

const suggestions = [
  "How do I invite people?",
  "How do I export my data?",
  "I want to talk to a person about my invoice",
];

const searchStatus = {
  running: "running",
  done: "done",
  stopped: "canceled",
  failed: "failed",
} as const;

const outcomeOf = ({ status, request }: Turn) => {
  if (request?.status === "sent") return "Sent. We answer by email within a day.";
  if (request?.status === "denied") return "Nothing was sent.";
  if (request?.problem) return `Not sent. ${request.problem}.`;
  if (status === "stopped") return "Stopped.";
  if (status === "failed") return "The answer did not arrive.";
  return "";
};

function Answer(props: {
  turn: Turn;
  onAskAgain: () => void;
  onApprove: (text: string) => void;
  onDeny: () => void;
}) {
  const { answer, status, search, articles, request } = props.turn;
  const outcome = outcomeOf(props.turn);
  return (
    <Stack gap="3">
      {search && (
        <ToolCall
          tool="Search the articles"
          status={search.found === undefined ? searchStatus[status] : "done"}
        >
          {search.found === undefined ? search.query : `${search.query}\n${search.found} found`}
        </ToolCall>
      )}
      {answer && <Markdown streaming={status === "running"}>{answer}</Markdown>}
      {articles && (
        <nav aria-label="Articles for this answer">
          <ul className="related">
            {articles.map(({ id, title }) => (
              <li key={id}>
                <PageLink to="/articles/$id" params={{ id }}>
                  {title}
                </PageLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {request && request.status !== "sent" && request.status !== "denied" && (
        <ApprovalRequest
          title="Send this to our support team?"
          action={request.text}
          status={request.status}
          decision="approve"
          approveLabel="Send it"
          editable
          onApprove={(text) => props.onApprove(text ?? request.text)}
          onDeny={props.onDeny}
          onRetry={() => props.onApprove(request.text)}
        />
      )}
      {outcome && (
        <Stack direction="row" gap="3" align="center" wrap>
          <Text tone={status === "failed" || request?.problem ? "danger" : "muted"}>{outcome}</Text>
          {status === "failed" && (
            <Button size="sm" variant="outline" onClick={props.onAskAgain}>
              Ask again
            </Button>
          )}
        </Stack>
      )}
    </Stack>
  );
}

function Ask() {
  const { turns, isRunning, ask, askAgain, stop, approve, deny } = useAssistant();
  const { prompt = "" } = Route.useSearch();
  const conversation = useRef<HTMLDivElement>(null);
  const last = turns.at(-1);
  const thenFocus = (act: () => void) => {
    act();
    conversation.current?.focus();
  };
  return (
    <div className="ask">
      <Heading level={1} size="xl">
        Ask a question
      </Heading>
      <noscript>
        <Text>
          The assistant needs JavaScript. You can still search the articles or write to us.
        </Text>
      </noscript>
      <Conversation ref={conversation} className="turns" aria-label="Your questions">
        {turns.length === 0 && (
          <Text tone="muted">
            The assistant answers from the articles, and shows which it used.
          </Text>
        )}
        {turns.flatMap((turn) => [
          <Message key={`${turn.id}-question`} from="user" author="You">
            {turn.question}
          </Message>,
          <Message
            key={turn.id}
            from="assistant"
            author="Assistant"
            streaming={turn.status === "running"}
          >
            <Answer
              turn={turn}
              onAskAgain={() => thenFocus(() => askAgain(turn))}
              onApprove={(text) => thenFocus(() => void approve(turn.id, text))}
              onDeny={() => thenFocus(() => deny(turn.id))}
            />
          </Message>,
        ])}
      </Conversation>
      {turns.length === 0 && (
        <Suggestions
          aria-label="Suggested questions"
          items={suggestions}
          onSelect={(question) => thenFocus(() => ask(question))}
        />
      )}
      <LiveRegion>{last ? outcomeOf(last) : ""}</LiveRegion>
      <PromptInput
        aria-label="Your question"
        defaultValue={prompt}
        maxLength={longestQuestion}
        placeholder="Ask about your account, billing or data"
        streaming={isRunning}
        onSubmit={ask}
        onStop={stop}
      />
    </div>
  );
}
