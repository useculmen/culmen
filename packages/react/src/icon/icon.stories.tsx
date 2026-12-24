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
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef, useState } from "react";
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
    <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
      {spec.props.size.type.map((size) => (
        <span key={size}>
          <Icon icon="generate" size={size} decorative /> {size}
        </span>
      ))}
    </div>
  ),
};

export const TwoTone: Story = {
  render: () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "2rem" }}>
      {[false, true].flatMap((twoTone) =>
        (["approval", "agent", "delete", "chart", "send"] as const).map((icon) => (
          <Icon key={`${icon} ${twoTone}`} icon={icon} twoTone={twoTone} decorative />
        )),
      )}
    </div>
  ),
};

export const PlaysOnHover: Story = {
  args: { icon: "delete", label: "Delete", twoTone: true, animated: true },
};

export const Imported: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "1rem", fontSize: "2rem" }}>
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

function Pair({ off, on, label }: { off: IconSource; on: IconSource; label: string }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Button
      variant="outline"
      startIcon={pressed ? on : off}
      aria-pressed={pressed}
      onClick={() => setPressed(!pressed)}
    >
      {label}
    </Button>
  );
}

export const ChangesInPlace: Story = {
  render: () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
      {pairs.map(([off, on, label]) => (
        <Pair key={label} off={off} on={on} label={label} />
      ))}
    </div>
  ),
};

export const FileTypes: Story = {
  render: () => (
    <ul
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(12rem, 1fr))",
        gap: "0.5rem",
        padding: 0,
        listStyle: "none",
        fontFamily: "var(--culmen-font-family-text)",
        fontSize: "0.875rem",
      }}
    >
      {[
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
      ].map((file) => (
        <li key={file} style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <Icon icon={fileTypeIcon(file)} decorative />
          {file}
        </li>
      ))}
    </ul>
  ),
};

export const FileTypeStyles: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {fileTypeStyles.map((style) => (
        <div
          key={style}
          style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "2rem" }}
        >
          {["index.ts", "app.tsx", "package.json", "main.py", "hero.png", "guide.pdf"].map(
            (file) => (
              <Icon key={file} icon={fileTypeIcon(file, style)} label={`${file}, ${style}`} />
            ),
          )}
        </div>
      ))}
    </div>
  ),
};

const names = Object.keys(finishes) as FinishName[];

function LiveApproval() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<IconViewer>(undefined);
  const [finish, setFinish] = useState<FinishName>("porcelain");
  useEffect(() => {
    const live = createIconViewer(canvas.current!, {
      icon: approvalModel,
      label: "Approved, in 3D",
    });
    viewer.current = live;
    return () => live.dispose();
  }, []);
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr)",
        gap: "1rem",
        justifyItems: "center",
      }}
    >
      <canvas ref={canvas} style={{ inlineSize: "16rem", blockSize: "16rem" }} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
        <Button size="sm" onClick={() => viewer.current?.play()}>
          Play
        </Button>
        {names.map((name) => (
          <Button
            key={name}
            size="sm"
            variant="outline"
            aria-pressed={finish === name}
            onClick={() => {
              setFinish(name);
              viewer.current?.update({ finish: name });
            }}
          >
            {name}
          </Button>
        ))}
      </div>
    </div>
  );
}

export const Live3D: Story = {
  name: "Live 3D",
  render: () => <LiveApproval />,
};

const Gallery = ({ icons }: { icons: readonly IconSource[] }) => (
  <ul
    style={{
      display: "grid",
      inlineSize: "60rem",
      maxInlineSize: "100%",
      gridTemplateColumns: "repeat(auto-fill, minmax(9rem, 1fr))",
      gap: "0.75rem",
      padding: 0,
      listStyle: "none",
      fontFamily: "var(--culmen-font-family-text)",
      fontSize: "0.875rem",
    }}
  >
    {icons.map((icon) => {
      const name = typeof icon === "string" ? icon : icon.name;
      return (
        <li key={name} style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <Icon icon={icon} decorative />
          {name}
        </li>
      );
    })}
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
