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
  type WhiteboardContent,
  type WhiteboardItem,
  type WhiteboardPerson,
} from "@culmen/core/engines/whiteboard";
import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button.tsx";
import { ChangeReview } from "../change-review/change-review.tsx";
import { Heading } from "../heading/heading.tsx";
import { createUseNarrow } from "../story-support/narrow.ts";
import { Whiteboard } from "../whiteboard/whiteboard.tsx";
import { createScreenStore, useScreen } from "./screen-store.ts";

const useNarrow = createUseNarrow("56rem");

const startView = { x: 72, y: 48, zoom: 0.75 };

interface BoardState {
  board: WhiteboardContent<WhiteboardItem>;
  operator: Operator | undefined;
  agents: readonly WhiteboardPerson[];
}

interface Shown {
  asked?: boolean;
  offered?: boolean;
}

const createBoard = () => {
  const { get, set, subscribe } = createScreenStore<BoardState>({
    board: launchBoard,
    operator: undefined,
    agents: [],
  });
  const write = (board: BoardState["board"]) => set({ board });
  const suggest = () => {
    const { operator } = get();
    if (operator) void suggestNextSteps(operator);
  };
  return {
    get,
    subscribe,
    write,
    suggest,
    connect: ({ asked, offered }: Shown) => {
      const operator = createOperator();
      const { changes, offer, destroy } = operator;
      set({ operator });
      const stop = changes.subscribe(() => set({ agents: agentsOnBoard(changes) }));
      offer(offerWhiteboard({ read: () => get().board, write }));
      if (offered) connectWebMcp(operator);
      if (asked) suggest();
      return () => {
        stop();
        destroy();
      };
    },
  };
};

interface BoardProps {
  shared: ReturnType<typeof createBoard>;
}

function Suggest({ shared }: BoardProps) {
  return (
    <Button size="sm" variant="outline" onClick={shared.suggest}>
      Suggest next steps
    </Button>
  );
}

function Review({ shared }: BoardProps) {
  const operator = useScreen(shared, () => shared.get().operator);
  const narrow = useNarrow();
  return (
    operator && (
      <ChangeReview
        staged={operator.changes}
        style={{
          flex: "none",
          alignSelf: narrow ? "stretch" : "start",
          maxInlineSize: narrow ? "none" : "22rem",
          maxBlockSize: narrow ? "40%" : "100%",
          overflow: "auto",
        }}
      />
    )
  );
}

function SharedBoard({ shared }: BoardProps) {
  return (
    <Whiteboard
      aria-label="Release retrospective"
      board={useScreen(shared, () => shared.get().board)}
      onBoardChange={shared.write}
      defaultView={startView}
      people={useScreen(shared, () => shared.get().agents)}
      style={{ flex: "1 1 0", minInlineSize: 0, minBlockSize: 0 }}
    />
  );
}

function WhiteboardBlock({ asked = false, offered = false }: Shown) {
  const [shared] = useState(createBoard);
  useEffect(() => shared.connect({ asked, offered }), [shared, asked, offered]);
  return (
    <main
      style={{
        display: "grid",
        gridTemplateRows: "auto minmax(0, 1fr)",
        gridTemplateColumns: "minmax(0, 1fr)",
        blockSize: "100dvh",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        fontFamily: "var(--culmen-font-family-text)",
      }}
    >
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem 1rem",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0.625rem 1rem",
        }}
      >
        <Heading level={1} size="sm">
          Release retrospective
        </Heading>
        <Suggest shared={shared} />
      </header>
      <div
        style={{
          display: "flex",
          flexDirection: useNarrow() ? "column" : "row",
          gap: "1rem",
          minBlockSize: 0,
          padding: "0 1rem 1rem",
        }}
      >
        <SharedBoard shared={shared} />
        <Review shared={shared} />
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
