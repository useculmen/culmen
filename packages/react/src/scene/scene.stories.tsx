import "@culmen/css/scene.css";
import spec from "@culmen/core/specs/scene";
import * as drawings from "@culmen/icons/scenes";
import type { Meta, StoryObj } from "@storybook/react-vite";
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
        flexWrap: "wrap",
        gap: "1rem",
        margin: 0,
        padding: 0,
        listStyle: "none",
        color: "var(--culmen-color-fg-default)",
        fontFamily: "var(--culmen-font-family-text)",
        fontSize: "0.875rem",
        textAlign: "center",
      }}
    >
      {scenes.map((scene) => (
        <li key={scene.name}>
          <Scene scene={scene} />
          {scene.name}
        </li>
      ))}
    </ul>
  ),
};
