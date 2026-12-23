import "@culmen/css/artifact-panel.css";
import "@culmen/css/dialog.css";
import "@culmen/css/link.css";
import "@culmen/css/media-viewer.css";
import type { MediaItem } from "@culmen/core";
import spec from "@culmen/core/specs/media-viewer";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ArtifactPanel } from "../artifact-panel/artifact-panel.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { Link } from "../link/link.tsx";
import { MediaViewer } from "./media-viewer.tsx";

const drawing = (width: number, height: number, inner: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${inner}</svg>`)}`;

const items: readonly MediaItem[] = [
  {
    id: "chart",
    name: "uploads-by-day.svg",
    alt: "Bar chart. Uploads rise each day after the launch.",
    src: drawing(
      960,
      540,
      '<rect width="960" height="540" fill="#14213d"/><path d="M120 460h720" stroke="#8ecae6" stroke-width="4"/><path d="M170 450v-90M290 450v-130M410 450v-190M530 450v-230M650 450v-300M770 450v-350" stroke="#8ecae6" stroke-width="64"/>',
    ),
  },
  {
    id: "poster",
    name: "launch-poster.svg",
    alt: "Launch poster. A sun over three hills.",
    src: drawing(
      540,
      760,
      '<rect width="540" height="760" fill="#ffb703"/><circle cx="270" cy="260" r="120" fill="#fb8500"/><path d="M0 560l180-160 150 130 90-70 120 100v200H0z" fill="#023047"/>',
    ),
  },
  {
    id: "flow",
    name: "retry-flow.svg",
    alt: "Diagram. A failed upload waits, tries again and then succeeds.",
    src: drawing(
      960,
      400,
      '<rect width="960" height="400" fill="#f1f5f9"/><g fill="#1d4ed8"><rect x="80" y="140" width="200" height="120" rx="12"/><rect x="380" y="140" width="200" height="120" rx="12"/><rect x="680" y="140" width="200" height="120" rx="12"/></g><path d="M280 200h100M580 200h100" stroke="#0f172a" stroke-width="6"/>',
    ),
  },
];

const meta = {
  title: "Components/Data display/MediaViewer",
  component: MediaViewer,
  parameters: { spec, layout: "padded" },
  args: { "aria-label": "Pictures for the launch", items },
} satisfies Meta<typeof MediaViewer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const OpenedFromAMessage: Story = {
  parameters: { docs: { story: { height: "36rem" } } },
  render: (args) => (
    <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.5rem" }}>
      <For each={items} keyed={(item) => item.id}>
        {(item) => (
          <Dialog.Root>
            <Dialog.Trigger
              variant="outline"
              aria-label={`Open ${item().name}`}
              style={{ "block-size": "auto", padding: "0.25rem" }}
            >
              <img
                src={item().src}
                alt=""
                style={{ "inline-size": "6rem", "block-size": "4.5rem", "object-fit": "cover" }}
              />
            </Dialog.Trigger>
            <Dialog.Content aria-label={args["aria-label"]}>
              <MediaViewer
                {...args}
                defaultValue={item().id}
                actions={(shown) => (
                  <Link href={shown().src} download={shown().name}>
                    Download
                  </Link>
                )}
              />
            </Dialog.Content>
          </Dialog.Root>
        )}
      </For>
    </div>
  ),
};

export const InAPanel: Story = {
  render: (args) => (
    <div style={{ "block-size": "32rem", "inline-size": "min(40rem, 100vi - 2rem)" }}>
      <ArtifactPanel
        items={[
          {
            id: "pictures",
            title: "Pictures for the launch",
            kind: "image",
            versions: [{ version: 1 }],
          },
        ]}
      >
        {() => <MediaViewer {...args} />}
      </ArtifactPanel>
    </div>
  ),
};
