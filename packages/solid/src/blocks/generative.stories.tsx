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
import type { A2uiValue } from "@culmen/core/adapters/a2ui";
import { createSignal, For, onCleanup, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Conversation } from "../conversation/conversation.tsx";
import { GenerativeMarkdown } from "../generative-markdown/generative-markdown.tsx";
import { McpAppFrame } from "../mcp-app-frame/mcp-app-frame.tsx";
import { Message } from "../message/message.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { withIcons } from "../story-support/icons.tsx";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { ToolCall } from "../tool-call/tool-call.tsx";

interface Turn {
  id: number;
  question: string;
  answer: string;
  length: number;
  app?: boolean;
}

const plans = "Which plan fits my team?";
const weather = "What is the weather in Lisbon?";

const replies: Record<string, Pick<Turn, "answer" | "app">> = {
  [plans]: { answer: generativeMarkdownFixture },
  [weather]: { answer: "Here is the forecast. You can page through the days.", app: true },
};

const reply = (question: string): Pick<Turn, "answer" | "app"> =>
  replies[question] ?? {
    answer: `<Alert title="Done" variant="success" description="${question.replaceAll('"', "")}" />`,
  };

const seatsIn = (data: A2uiValue) =>
  typeof data === "object" && data !== null && "seats" in data ? Number(data["seats"]) : undefined;

const column = {
  "box-sizing": "border-box",
  "inline-size": "100%",
  "max-inline-size": "48rem",
  "min-block-size": 0,
  "margin-inline": "auto",
} as const;

function GenerativeAnswers(props: { question?: string; length?: number }) {
  const [data, setData] = createSignal<A2uiValue>({ seats: 3 });
  const [turns, setTurns] = createSignal<readonly Turn[]>(() => {
    if (props.question === undefined) return [];
    const { answer, app } = reply(props.question);
    return [
      {
        id: 0,
        question: props.question,
        answer,
        length: props.length ?? answer.length,
        ...(app && { app }),
      },
    ];
  });
  const last = () => turns().at(-1);
  const streaming = () => (last()?.length ?? 0) < (last()?.answer.length ?? 0);
  const next = () => {
    const seats = seatsIn(data());
    return last()?.question === plans && seats
      ? [`Start the Team plan with ${seats} ${seats === 1 ? "seat" : "seats"}`, weather]
      : [plans, weather];
  };
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => clearInterval(timer);
  onCleanup(stop);
  const settle = () => {
    stop();
    setTurns((before) =>
      before.map((turn) => ({ ...turn, answer: turn.answer.slice(0, turn.length) })),
    );
  };
  const ask = (question: string) => {
    if (question.trim() === "") return;
    settle();
    setTurns((before) => [
      ...before,
      { id: before.length, question, length: 0, ...reply(question) },
    ]);
    timer = setInterval(() => {
      setTurns((before) =>
        before.map((turn) =>
          turn.length < turn.answer.length ? { ...turn, length: turn.length + 6 } : turn,
        ),
      );
      if (!streaming()) stop();
    }, 30);
  };
  return (
    <div
      style={{
        display: "grid",
        "grid-template-rows": "1fr auto",
        "grid-template-columns": "minmax(0, 1fr)",
        "block-size": "100dvh",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        "font-family": "var(--culmen-font-family-text)",
      }}
    >
      <div style={{ ...column, padding: "1rem 1.5rem" }}>
        <Conversation aria-label="Conversation with the assistant">
          <For each={turns()} keyed={(turn) => turn.id}>
            {(turn) => (
              <>
                <Message from="user" author="You">
                  {turn().question}
                </Message>
                <div style={{ display: "grid", gap: "0.75rem" }}>
                  <Show when={turn().app}>
                    <ToolCall tool="forecast" state="succeeded">
                      city: Lisbon
                    </ToolCall>
                  </Show>
                  <Message author="Assistant" streaming={turn().length < turn().answer.length}>
                    <GenerativeMarkdown
                      streaming={turn().length < turn().answer.length}
                      data={data()}
                      onDataChange={setData}
                    >
                      {turn().answer.slice(0, turn().length)}
                    </GenerativeMarkdown>
                  </Message>
                  <Show when={turn().app && turn().length >= turn().answer.length}>
                    <McpAppFrame
                      {...mcpAppFixture}
                      onToolCall={() => ({
                        content: [],
                        structuredContent: { summary: "Lisbon tomorrow: light rain, 19 °C." },
                      })}
                    />
                  </Show>
                </div>
              </>
            )}
          </For>
        </Conversation>
      </div>
      <div style={{ ...column, display: "grid", gap: "0.75rem", padding: "0 1.5rem 1.5rem" }}>
        <Suggestions aria-label="Suggested questions" items={next()} onSelect={ask} />
        <PromptEditor
          aria-label="Message the assistant"
          placeholder="Ask a question"
          streaming={streaming()}
          onSubmit={(_, text) => ask(text)}
          onStop={settle}
        />
      </div>
    </div>
  );
}

const meta = {
  title: "Blocks/Generative answers",
  component: GenerativeAnswers,
  decorators: [withIcons],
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
