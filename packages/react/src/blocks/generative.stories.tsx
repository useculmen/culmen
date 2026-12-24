import "@culmen/css/alert.css";
import "@culmen/css/card.css";
import "@culmen/css/conversation.css";
import "@culmen/css/generative-markdown.css";
import "@culmen/css/grid.css";
import "@culmen/css/mcp-app-frame.css";
import "@culmen/css/message.css";
import "@culmen/css/number-field.css";
import "@culmen/css/prompt-editor.css";
import "@culmen/css/suggestions.css";
import "@culmen/css/tool-call.css";
import { generativeMarkdownFixture } from "@culmen/conformance/generative-markdown-fixture";
import { mcpAppFixture } from "@culmen/conformance/mcp-app-fixtures";
import { plans, reply, seatsIn, weather, type Turn } from "@culmen/conformance/samples/generative";
import type { A2uiValue } from "@culmen/core/adapters/a2ui";
import { memo, useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Conversation } from "../conversation/conversation.tsx";
import { GenerativeMarkdown } from "../generative-markdown/generative-markdown.tsx";
import { McpAppFrame } from "../mcp-app-frame/mcp-app-frame.tsx";
import { Message } from "../message/message.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { ToolCall } from "../tool-call/tool-call.tsx";
import { cached, createScreenStore, keepingItems, useScreen } from "./screen-store.ts";

const column = {
  boxSizing: "border-box",
  inlineSize: "100%",
  maxInlineSize: "48rem",
  minBlockSize: 0,
  marginInline: "auto",
} as const;

interface GenerativeAnswersProps {
  question?: string;
  length?: number;
}

const firstTurns = ({ question, length }: GenerativeAnswersProps): readonly Turn[] => {
  if (question === undefined) return [];
  const { answer, app } = reply(question);
  return [{ id: 0, question, answer, length: length ?? answer.length, ...(app && { app }) }];
};

const isWriting = ({ length, answer }: Turn) => length < answer.length;

const createAnswers = (first: GenerativeAnswersProps) => {
  const store = createScreenStore<{ data: A2uiValue; turns: readonly Turn[] }>({
    data: { seats: 3 },
    turns: firstTurns(first),
  });
  const { get, set } = store;
  const keepIds = keepingItems<number>();
  const nextQuestions = cached((question: string | undefined, seats: number | undefined) =>
    question === plans && seats
      ? [`Start the Team plan with ${seats} ${seats === 1 ? "seat" : "seats"}`, weather]
      : [plans, weather],
  );
  let timer: ReturnType<typeof setInterval> | undefined;

  const last = () => get().turns.at(-1);
  const isStreaming = () => {
    const turn = last();
    return turn !== undefined && isWriting(turn);
  };
  const stop = () => clearInterval(timer);
  const change = (update: (turn: Turn) => Turn) =>
    set({ turns: get().turns.map((turn) => (isWriting(turn) ? update(turn) : turn)) });
  const settle = () => {
    stop();
    change((turn) => ({ ...turn, answer: turn.answer.slice(0, turn.length) }));
  };

  return {
    ...store,
    ids: () => keepIds(get().turns.map(({ id }) => id)),
    turn: (id: number) => get().turns.find((turn) => turn.id === id)!,
    next: () => nextQuestions(last()?.question, seatsIn(get().data)),
    isStreaming,
    enter: (data: A2uiValue) => set({ data }),
    stop,
    settle,
    ask: (question: string) => {
      if (question.trim() === "") return;
      settle();
      const { turns } = get();
      set({ turns: [...turns, { id: turns.length, question, length: 0, ...reply(question) }] });
      timer = setInterval(() => {
        change((turn) => ({ ...turn, length: turn.length + 6 }));
        if (!isStreaming()) stop();
      }, 30);
    },
  };
};

interface AnswersProps {
  answers: ReturnType<typeof createAnswers>;
}

interface TurnProps extends AnswersProps {
  id: number;
}

function Answer({ answers, id }: TurnProps) {
  const streaming = useScreen(answers, () => isWriting(answers.turn(id)));
  const text = useScreen(answers, () => {
    const { answer, length } = answers.turn(id);
    return answer.slice(0, length);
  });
  const data = useScreen(answers, () => answers.get().data);
  return (
    <Message author="Assistant" streaming={streaming}>
      <GenerativeMarkdown streaming={streaming} data={data} onDataChange={answers.enter}>
        {text}
      </GenerativeMarkdown>
    </Message>
  );
}

const showTomorrow = () => ({
  content: [],
  structuredContent: { summary: "Lisbon tomorrow: light rain, 19 °C." },
});

function Forecast({ answers, id }: TurnProps) {
  const isDone = useScreen(answers, () => !isWriting(answers.turn(id)));
  return isDone && <McpAppFrame {...mcpAppFixture} onToolCall={showTomorrow} />;
}

const TurnRow = memo(function TurnRow({ answers, id }: TurnProps) {
  const { question, app } = answers.turn(id);
  return (
    <>
      <Message from="user" author="You">
        {question}
      </Message>
      <div style={{ display: "grid", gap: "0.75rem" }}>
        {app && (
          <ToolCall tool="forecast" status="done">
            city: Lisbon
          </ToolCall>
        )}
        <Answer answers={answers} id={id} />
        {app && <Forecast answers={answers} id={id} />}
      </div>
    </>
  );
});

function Turns({ answers }: AnswersProps) {
  const ids = useScreen(answers, answers.ids);
  return (
    <>
      {ids.map((id) => (
        <TurnRow key={id} answers={answers} id={id} />
      ))}
    </>
  );
}

function NextQuestions({ answers }: AnswersProps) {
  return (
    <Suggestions
      aria-label="Suggested questions"
      items={useScreen(answers, answers.next)}
      onSelect={answers.ask}
    />
  );
}

function Prompt({ answers }: AnswersProps) {
  return (
    <PromptEditor
      aria-label="Message the assistant"
      placeholder="Ask a question"
      streaming={useScreen(answers, answers.isStreaming)}
      onSubmit={(_, text) => answers.ask(text)}
      onStop={answers.settle}
    />
  );
}

function GenerativeAnswers(props: GenerativeAnswersProps) {
  const [answers] = useState(() => createAnswers(props));
  useEffect(() => answers.stop, [answers]);
  return (
    <div
      style={{
        display: "grid",
        gridTemplateRows: "1fr auto",
        gridTemplateColumns: "minmax(0, 1fr)",
        blockSize: "100dvh",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        fontFamily: "var(--culmen-font-family-text)",
      }}
    >
      <div style={{ ...column, padding: "1rem 1.5rem" }}>
        <Conversation aria-label="Conversation with the assistant">
          <Turns answers={answers} />
        </Conversation>
      </div>
      <div style={{ ...column, display: "grid", gap: "0.75rem", padding: "0 1.5rem 1.5rem" }}>
        <NextQuestions answers={answers} />
        <Prompt answers={answers} />
      </div>
    </div>
  );
}

const meta = {
  title: "Blocks/Interactive responses",
  component: GenerativeAnswers,
  parameters: {
    screenshot: { width: 768, height: 776 },
    layout: "fullscreen",
    docs: { story: { height: "52rem" } },
  },
} satisfies Meta<typeof GenerativeAnswers>;

export default meta;

type Story = StoryObj<typeof meta>;

export const GenerativeComparison: Story = { args: { question: plans } };

export const GenerativeStreaming: Story = {
  args: { question: plans, length: generativeMarkdownFixture.indexOf("Team") - 4 },
};

export const GenerativeApp: Story = { args: { question: weather } };
