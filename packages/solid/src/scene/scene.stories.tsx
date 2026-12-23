import "@culmen/css/scene.css";
import spec from "@culmen/core/specs/scene";
import {
  allDoneScene,
  noResultsScene,
  nothingYetScene,
  offlineScene,
  sceneNames,
} from "@culmen/icons/scenes";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Scene } from "./scene.tsx";

const scenes = [nothingYetScene, noResultsScene, allDoneScene, offlineScene];

const meta = {
  title: "Foundations/Scene",
  component: Scene,
  parameters: { spec },
  args: { scene: nothingYetScene },
  argTypes: {
    scene: {
      control: "select",
      options: sceneNames,
      mapping: Object.fromEntries(scenes.map((scene) => [scene.name, scene])),
    },
  },
} satisfies Meta<typeof Scene>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AllScenes: Story = {
  render: () => (
    <ul
      style={{
        display: "flex",
        "flex-wrap": "wrap",
        gap: "1rem",
        margin: 0,
        padding: 0,
        "list-style": "none",
        color: "var(--culmen-color-fg-default)",
        "font-family": "var(--culmen-font-family-text)",
        "font-size": "0.875rem",
        "text-align": "center",
      }}
    >
      <For each={scenes}>
        {(scene) => (
          <li>
            <Scene scene={scene} />
            {scene.name}
          </li>
        )}
      </For>
    </ul>
  ),
};
