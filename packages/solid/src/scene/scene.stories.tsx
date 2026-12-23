import "@culmen/css/scene.css";
import spec from "@culmen/core/specs/scene";
import * as drawings from "@culmen/icons/scenes";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Scene } from "./scene.tsx";

const { sceneNames, ...byExport } = drawings;
const scenes = sceneNames.map((name) =>
  Object.values(byExport).find((scene) => scene.name === name)!,
);

const meta = {
  title: "Foundations/Scene",
  component: Scene,
  parameters: { spec },
  args: { scene: drawings.nothingYetScene },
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
  parameters: { screenshot: { width: 800, height: 600 } },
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
