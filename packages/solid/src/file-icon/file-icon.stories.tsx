import "@culmen/css/file-icon.css";
import spec from "@culmen/core/specs/file-icon";
import fileIconSprite from "@culmen/icons/files.svg?url";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { FileIcon, FileIconProvider } from "./file-icon.tsx";

const meta: Meta<typeof FileIcon> = {
  title: "Foundations/FileIcon",
  component: FileIcon,
  parameters: { spec },
  args: { name: "src/app.tsx", label: "TypeScript React file" },
  decorators: [(Story) => <FileIconProvider sprite={fileIconSprite}>{Story()}</FileIconProvider>],
};

export default meta;

type Story = StoryObj<typeof FileIcon>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "1rem", "align-items": "center" }}>
      <For each={spec.props.size.type}>
        {(size) => (
          <span>
            <FileIcon name="index.ts" size={size} decorative /> {size}
          </span>
        )}
      </For>
    </div>
  ),
};

export const AProject: Story = {
  render: () => (
    <ul
      style={{
        display: "grid",
        "grid-template-columns": "repeat(auto-fill, minmax(12rem, 1fr))",
        gap: "0.5rem",
        padding: 0,
        "list-style": "none",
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
            <FileIcon name={file} decorative />
            {file}
          </li>
        )}
      </For>
    </ul>
  ),
};
