import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/number-field.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/icon.css";
import "@culmen/css/select.css";
import "@culmen/css/switch.css";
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
import { culmenCatalogId } from "@culmen/core/adapters/a2ui-catalog";
import spec from "@culmen/core/specs/a2ui-surface";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { culmenCatalogs } from "../a2ui-catalog/a2ui-catalog.tsx";
import { A2uiSurface, a2uiCatalogs } from "./a2ui-surface.tsx";

const meta = {
  title: "Components/Agents/A2uiSurface",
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

const culmen = { "@catalogId": culmenCatalogId };

export const CulmenFields: Story = {
  args: {
    catalogs: { ...a2uiCatalogs, ...culmenCatalogs },
    surface: {
      id: "delivery",
      catalogId: a2uiSurfaceFixture.catalogId,
      sendDataModel: false,
      data: { country: "in", boxes: 2, gift: true },
      components: {
        root: { id: "root", component: "Column", children: ["country", "boxes", "gift"] },
        country: {
          ...culmen,
          id: "country",
          component: "Select",
          label: "Country",
          items: [
            { value: "in", label: "India" },
            { value: "jp", label: "Japan" },
          ],
          value: { "@path": "/country" },
        },
        boxes: {
          ...culmen,
          id: "boxes",
          component: "NumberField",
          label: "Boxes",
          min: 1,
          value: { "@path": "/boxes" },
        },
        gift: {
          ...culmen,
          id: "gift",
          component: "Switch",
          children: "Wrap as a gift",
          checked: { "@path": "/gift" },
        },
      },
    },
  },
};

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
