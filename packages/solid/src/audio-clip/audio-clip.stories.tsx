import "@culmen/css/audio-clip.css";
import spec from "@culmen/core/specs/audio-clip";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { loudness, toneUrl } from "@culmen/conformance/samples/tone";
import { AudioClip } from "./audio-clip.tsx";

const meta = {
  title: "Components/Data display/AudioClip",
  component: AudioClip,
  parameters: { spec, layout: "padded" },
  args: {
    "aria-label": "Voice message from Maya Chen",
    src: toneUrl(12),
    duration: 12,
    peaks: loudness(12),
    transcript: "I tried the retry on a slow connection, and the second wait is still too short.",
  },
} satisfies Meta<typeof AudioClip>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithoutWaveform: Story = {
  render: () => <AudioClip aria-label="Summary, read aloud" src={toneUrl(5)} duration={5} />,
};
