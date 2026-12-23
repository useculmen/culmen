import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import spec from "@culmen/core/specs/icon";
import {
  approvalIcon,
  copiedIcon,
  copyIcon,
  fileTypeIcon,
  fileTypeStyles,
  iconNames,
  type IconSource,
  lockIcon,
  microphoneIcon,
  microphoneOffIcon,
  pauseIcon,
  playIcon,
  unlockIcon,
} from "@culmen/icons";
import { approvalIcon as approvalModel } from "@culmen/icons/3d";
import {
  createIconViewer,
  finishes,
  type FinishName,
  type IconViewer,
} from "@culmen/icons/3d/viewer";
import * as filledIcons from "@culmen/icons/filled";
import { createSignal, For, onSettled } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Icon } from "./icon.tsx";

const meta: Meta<typeof Icon> = {
  title: "Foundations/Icon",
  component: Icon,
  parameters: { spec },
  args: { icon: "search", label: "Search" },
};

export default meta;

type Story = StoryObj<typeof Icon>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "1rem", "align-items": "center" }}>
      <For each={spec.props.size.type}>
        {(size) => (
          <span>
            <Icon icon="generate" size={size} decorative /> {size}
          </span>
        )}
      </For>
    </div>
  ),
};

export const TwoTone: Story = {
  render: () => (
    <div style={{ display: "flex", "flex-wrap": "wrap", gap: "1rem", "font-size": "2rem" }}>
      <For each={[false, true]}>
        {(twoTone) => (
          <For each={["approval", "agent", "delete", "chart", "send"] as const}>
            {(icon) => <Icon icon={icon} twoTone={twoTone} decorative />}
          </For>
        )}
      </For>
    </div>
  ),
};

export const PlaysOnHover: Story = {
  args: { icon: "delete", label: "Delete", twoTone: true, animated: true },
};

export const Imported: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "1rem", "font-size": "2rem" }}>
      <Icon icon={approvalIcon} decorative />
      <Icon icon={filledIcons.approvalIcon} twoTone decorative />
    </div>
  ),
};

const pairs = [
  [playIcon, pauseIcon, "Play"],
  [copyIcon, copiedIcon, "Copy"],
  [microphoneIcon, microphoneOffIcon, "Mute"],
  [lockIcon, unlockIcon, "Unlock"],
] as const;

export const ChangesInPlace: Story = {
  render: () => (
    <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.5rem" }}>
      <For each={pairs}>
        {([off, on, label]) => {
          const [pressed, setPressed] = createSignal(false);
          return (
            <Button
              variant="outline"
              startIcon={pressed() ? on : off}
              aria-pressed={pressed() ? "true" : "false"}
              onClick={() => setPressed(!pressed())}
            >
              {label}
            </Button>
          );
        }}
      </For>
    </div>
  ),
};

export const FileTypes: Story = {
  render: () => (
    <ul
      style={{
        display: "grid",
        "grid-template-columns": "repeat(auto-fill, minmax(12rem, 1fr))",
        gap: "0.5rem",
        padding: 0,
        "list-style": "none",
        "font-family": "var(--culmen-font-family-text)",
        "font-size": "0.875rem",
      }}
    >
      <For
        each={[
          "package.json",
          "pnpm-workspace.yaml",
          "README.md",
          "LICENSE",
          ".gitignore",
          ".env",
          "Dockerfile",
          "vite.config.ts",
          "src/index.ts",
          "src/app.tsx",
          "src/app.test.ts",
          "src/types.d.ts",
          "src/styles.css",
          "server/main.go",
          "scripts/build.py",
          "scripts/deploy.sh",
          "data/users.csv",
          "public/logo.svg",
          "public/hero.png",
          "docs/guide.pdf",
          "schema.graphql",
          "notes.txt",
          "release.zip",
          "Makefile",
        ]}
      >
        {(file) => (
          <li style={{ display: "flex", gap: "0.5rem", "align-items": "center" }}>
            <Icon icon={fileTypeIcon(file)} decorative />
            {file}
          </li>
        )}
      </For>
    </ul>
  ),
};

export const FileTypeStyles: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "1rem" }}>
      <For each={fileTypeStyles}>
        {(style) => (
          <div style={{ display: "flex", "flex-wrap": "wrap", gap: "1rem", "font-size": "2rem" }}>
            <For each={["index.ts", "app.tsx", "package.json", "main.py", "hero.png", "guide.pdf"]}>
              {(file) => <Icon icon={fileTypeIcon(file, style)} label={`${file}, ${style}`} />}
            </For>
          </div>
        )}
      </For>
    </div>
  ),
};

const names = Object.keys(finishes) as FinishName[];

function LiveApproval() {
  let canvas!: HTMLCanvasElement;
  let viewer: IconViewer | undefined;
  const [finish, setFinish] = createSignal<FinishName>("porcelain");
  onSettled(() => {
    viewer = createIconViewer(canvas, { icon: approvalModel, label: "Approved, in 3D" });
    return () => viewer?.dispose();
  });
  return (
    <div
      style={{
        display: "grid",
        "grid-template-columns": "minmax(0, 1fr)",
        gap: "1rem",
        "justify-items": "center",
      }}
    >
      <canvas ref={canvas} style={{ "inline-size": "16rem", "block-size": "16rem" }} />
      <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.5rem" }}>
        <Button size="sm" onClick={() => viewer?.play()}>
          Play
        </Button>
        <For each={names}>
          {(name) => (
            <Button
              size="sm"
              variant="outline"
              aria-pressed={finish() === name ? "true" : "false"}
              onClick={() => {
                setFinish(name);
                viewer?.update({ finish: name });
              }}
            >
              {name}
            </Button>
          )}
        </For>
      </div>
    </div>
  );
}

export const Live3D: Story = {
  name: "Live 3D",
  render: () => <LiveApproval />,
};

const Gallery = (props: { icons: readonly IconSource[] }) => (
  <ul
    style={{
      display: "grid",
      "inline-size": "60rem",
      "max-inline-size": "100%",
      "grid-template-columns": "repeat(auto-fill, minmax(9rem, 1fr))",
      gap: "0.75rem",
      padding: 0,
      "list-style": "none",
      "font-family": "var(--culmen-font-family-text)",
      "font-size": "0.875rem",
    }}
  >
    <For each={props.icons}>
      {(icon) => (
        <li style={{ display: "flex", gap: "0.5rem", "align-items": "center" }}>
          <Icon icon={icon} decorative />
          {typeof icon === "string" ? icon : icon.name}
        </li>
      )}
    </For>
  </ul>
);

const wholeGallery = { screenshot: { width: 1024, height: 1760 } };

export const AllIcons: Story = {
  parameters: wholeGallery,
  render: () => <Gallery icons={iconNames} />,
};

const filledByName = new Map<string, IconSource>(
  Object.values(filledIcons).map((icon) => [icon.name, icon]),
);

export const AllFilledIcons: Story = {
  parameters: wholeGallery,
  render: () => <Gallery icons={iconNames.map((name) => filledByName.get(name)!)} />,
};
