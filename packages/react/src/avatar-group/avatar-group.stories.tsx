import "@culmen/css/avatar-group.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/avatar-group";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack } from "../stack/stack.tsx";
import { AvatarGroup } from "./avatar-group.tsx";

const meta = {
  title: "Components/Data display/AvatarGroup",
  component: AvatarGroup,
  parameters: { spec },
  args: {
    "aria-label": "Members of the design channel",
    people: ["Ada Reyes", "Ben Ito", "Cal Okoye", "Dee Park", "Eli Moss", "Fay Lind"].map(
      (name) => ({ name }),
    ),
  },
} satisfies Meta<typeof AvatarGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <Stack gap="4">
      {spec.props.size.type.map((size) => (
        <AvatarGroup key={size} {...args} size={size} total={size === "lg" ? 1200 : 6} />
      ))}
    </Stack>
  ),
};
