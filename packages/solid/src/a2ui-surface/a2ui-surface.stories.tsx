import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/dialog.css";
import "@culmen/css/field.css";
import "@culmen/css/markdown.css";
import "@culmen/css/radio-group.css";
import "@culmen/css/skeleton.css";
import "@culmen/css/slider.css";
import "@culmen/css/tabs.css";
import "@culmen/css/text-field.css";
import "@culmen/css/a2ui-surface.css";
import { a2uiControlsFixture, a2uiSurfaceFixture } from "@culmen/conformance/a2ui-fixtures";
import { applyA2uiMessage } from "@culmen/core/adapters/a2ui";
import spec from "@culmen/core/specs/a2ui-surface";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { A2uiSurface } from "./a2ui-surface.tsx";

const meta = {
  title: "AI/A2uiSurface",
  component: A2uiSurface,
  parameters: { spec },
  args: { surface: a2uiSurfaceFixture },
  render: (args) => {
    const [surfaces, setSurfaces] = createSignal({ [args.surface.id]: args.surface });
    return (
      <div style={{ "inline-size": "22rem" }}>
        <A2uiSurface
          {...args}
          surface={surfaces()[args.surface.id]!}
          onDataChange={(path, value) =>
            setSurfaces((current) =>
              applyA2uiMessage(current, {
                version: "1.0",
                updateDataModel: { surfaceId: args.surface.id, path, value },
              }),
            )
          }
        />
      </div>
    );
  },
} satisfies Meta<typeof A2uiSurface>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BookingForm: Story = {};

export const TemplateList: Story = {
  args: {
    surface: {
      id: "times",
      catalogId: a2uiSurfaceFixture.catalogId,
      sendDataModel: false,
      data: {
        times: [
          { time: "18:00", note: "Window table" },
          { time: "19:30", note: "Bar seating" },
        ],
      },
      components: {
        root: { id: "root", component: "Column", children: ["heading", "list"] },
        heading: { id: "heading", component: "Text", text: "#### Open times" },
        list: { id: "list", component: "List", children: { componentId: "slot", path: "/times" } },
        slot: { id: "slot", component: "Row", justify: "spaceBetween", children: ["time", "note"] },
        time: { id: "time", component: "Text", text: { "@path": "time" } },
        note: { id: "note", component: "Text", text: { "@path": "note" }, variant: "caption" },
      },
    },
  },
};

export const Controls: Story = { args: { surface: a2uiControlsFixture } };

export const Streaming: Story = {
  args: {
    streaming: true,
    surface: {
      ...a2uiSurfaceFixture,
      components: Object.fromEntries(
        ["root", "body", "title", "name"].map((id) => [id, a2uiSurfaceFixture.components[id]!]),
      ),
    },
  },
};
