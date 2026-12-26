import "@culmen/css/whiteboard.css";
import "@culmen/css/badge.css";
import {
  boardPeople,
  crowdedBoard,
  drawnBoard,
  launchBoard,
  photoBoard,
  resolvePhoto,
  signUpBoard,
  taskBoard,
  taskKind,
} from "@culmen/conformance/samples/whiteboard";
import spec from "@culmen/core/specs/whiteboard";
import { checkIcon } from "@culmen/icons";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { TaskCard } from "../story-support/task-card.tsx";
import { Whiteboard } from "./whiteboard.tsx";

const meta = {
  title: "Components/Data display/Whiteboard",
  component: Whiteboard,
  parameters: { spec, layout: "fullscreen", screenshot: { width: 1024, height: 520 } },
  args: { "aria-label": "Release retrospective", defaultBoard: launchBoard },
  render: (args) => (
    <div style={{ "block-size": "30rem" }}>
      <Whiteboard {...args} />
    </div>
  ),
} satisfies Meta<typeof Whiteboard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = { parameters: { phoneHeight: 520 } };

export const Selected: Story = { args: { defaultSelection: ["plan", "ready"] } };

export const ReadOnly: Story = { args: { readOnly: true } };

export const StartEmpty: Story = {
  args: { defaultBoard: { version: 1, objects: [] } },
};

export const WithConnectors: Story = {
  args: {
    "aria-label": "Sign-up flow",
    defaultBoard: signUpBoard,
    defaultSelection: ["known-form"],
  },
};

export const WithYourOwnObjects: Story = {
  args: {
    "aria-label": "Sign-in plan",
    defaultBoard: taskBoard,
    kinds: [{ ...taskKind, icon: checkIcon, component: TaskCard }],
  },
};

export const ManyObjects: Story = {
  args: {
    "aria-label": "Everything we plan",
    defaultBoard: crowdedBoard(64),
    defaultView: { x: 72, y: 24, zoom: 0.12 },
    kinds: [{ ...taskKind, icon: checkIcon, component: TaskCard }],
  },
};

export const WithDrawings: Story = {
  args: {
    "aria-label": "Release retrospective",
    defaultBoard: drawnBoard,
    defaultTool: "pen",
  },
};

export const WithPeople: Story = { args: { people: boardPeople } };

export const WithImages: Story = {
  args: {
    "aria-label": "Cover ideas",
    defaultBoard: photoBoard,
    resolveImage: resolvePhoto,
    uploadImage: (file) => Promise.resolve(URL.createObjectURL(file)),
  },
};
