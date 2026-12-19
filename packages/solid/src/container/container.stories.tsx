import "@culmen/css/container.css";
import "@culmen/css/text.css";
import spec from "@culmen/core/specs/container";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Text } from "../text/text.tsx";
import { Container } from "./container.tsx";

const meta = {
  title: "Foundations/Container",
  component: Container,
  parameters: { spec, screenshot: { width: 900, height: 300 } },
  args: { size: "sm" },
  render: (args) => (
    <div style={{ "inline-size": "52rem" }}>
      <Container {...args} style={{ outline: "1px dashed var(--culmen-color-border-default)" }}>
        <Text as="p">
          A container keeps a page's content at a readable width and centers it. Its sides are
          padded, so text never touches the edge of a narrow screen.
        </Text>
      </Container>
    </div>
  ),
} satisfies Meta<typeof Container>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Small: Story = {};

export const Medium: Story = { args: { size: "md" } };
