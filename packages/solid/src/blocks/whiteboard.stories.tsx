import "@culmen/css/button.css";
import "@culmen/css/change-review.css";
import "@culmen/css/heading.css";
import "@culmen/css/whiteboard.css";
import { launchBoard } from "@culmen/conformance/samples/whiteboard";
import { suggestNextSteps } from "@culmen/conformance/samples/whiteboard-screen";
import { connectWebMcp } from "@culmen/core/adapters/webmcp";
import { createOperator, type Operator } from "@culmen/core/engines/bridge";
import {
  agentsOnBoard,
  offerWhiteboard,
  type WhiteboardPerson,
} from "@culmen/core/engines/whiteboard";
import { createSignal, flush, onSettled, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { ChangeReview } from "../change-review/change-review.tsx";
import { Heading } from "../heading/heading.tsx";
import { createNarrow } from "../story-support/narrow.ts";
import { Whiteboard } from "../whiteboard/whiteboard.tsx";

function WhiteboardBlock(props: { asked?: boolean; offered?: boolean }) {
  const [board, setBoard] = createSignal(launchBoard);
  const [operator, setOperator] = createSignal<Operator>();
  const [agents, setAgents] = createSignal<readonly WhiteboardPerson[]>([]);
  const narrow = createNarrow("56rem");
  const suggest = () => {
    const made = operator();
    if (made) void suggestNextSteps(made);
  };
  onSettled(() => {
    const made = createOperator();
    const { changes, offer, destroy } = made;
    setOperator(() => made);
    const stop = changes.subscribe(() => setAgents(agentsOnBoard(changes)));
    offer(
      offerWhiteboard({
        read: board,
        write: (next) => {
          setBoard(next);
          flush();
        },
      }),
    );
    if (props.offered) connectWebMcp(made);
    if (props.asked) void suggestNextSteps(made);
    return () => {
      stop();
      destroy();
    };
  });
  return (
    <main
      style={{
        display: "grid",
        "grid-template-rows": "auto minmax(0, 1fr)",
        "grid-template-columns": "minmax(0, 1fr)",
        "block-size": "100dvh",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        "font-family": "var(--culmen-font-family-text)",
      }}
    >
      <header
        style={{
          display: "flex",
          "flex-wrap": "wrap",
          gap: "0.5rem 1rem",
          "align-items": "center",
          "justify-content": "space-between",
          padding: "0.625rem 1rem",
        }}
      >
        <Heading level={1} size="sm">
          Release retrospective
        </Heading>
        <Button size="sm" variant="outline" onClick={suggest}>
          Suggest next steps
        </Button>
      </header>
      <div
        style={{
          display: "flex",
          "flex-direction": narrow() ? "column" : "row",
          gap: "1rem",
          "min-block-size": 0,
          padding: "0 1rem 1rem",
        }}
      >
        <Whiteboard
          aria-label="Release retrospective"
          board={board()}
          onBoardChange={setBoard}
          defaultView={{ x: 72, y: 48, zoom: 0.75 }}
          people={agents()}
          style={{ flex: "1 1 0", "min-inline-size": 0, "min-block-size": 0 }}
        />
        <Show when={operator()}>
          {(made) => (
            <ChangeReview
              staged={made().changes}
              style={{
                flex: "none",
                "align-self": narrow() ? "stretch" : "start",
                "max-inline-size": narrow() ? "none" : "22rem",
                "max-block-size": narrow() ? "40%" : "100%",
                overflow: "auto",
              }}
            />
          )}
        </Show>
      </div>
    </main>
  );
}

const meta = {
  title: "Blocks/Whiteboard with an agent",
  parameters: {
    screenshot: { width: 1280, height: 860 },
    layout: "fullscreen",
    docs: { story: { height: "54rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const BoardStart: Story = { render: () => <WhiteboardBlock /> };

export const BoardWithChanges: Story = {
  parameters: { phoneHeight: 896, ready: ".culmen-change-review li:nth-of-type(6)" },
  render: () => <WhiteboardBlock asked />,
};

export const BoardForAgents: Story = { render: () => <WhiteboardBlock offered /> };
