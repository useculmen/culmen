import "@culmen/css/artifact-panel.css";
import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/code-block.css";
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
import {
  a2uiControlsFixture,
  a2uiDeliveryFixture,
  a2uiSurfaceFixture,
  a2uiTimesFixture,
} from "@culmen/conformance/a2ui-fixtures";
import type { ArtifactRow } from "@culmen/core";
import { applyA2uiMessage, writeA2uiData } from "@culmen/core/adapters/a2ui";
import spec from "@culmen/core/specs/a2ui-surface";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { culmenCatalogs, loadA2uiSpecs } from "../a2ui-catalog/index.ts";
import { ArtifactPanel } from "../artifact-panel/artifact-panel.tsx";
import { CodeBlock } from "../code-block/code-block.tsx";
import { A2uiSurface, a2uiCatalogs, type A2uiSurfaceProps } from "./index.ts";

const Editing = (args: A2uiSurfaceProps) => {
  const [surfaces, setSurfaces] = useState({ [args.surface.id]: args.surface });
  return (
    <div style={{ inlineSize: "22rem" }}>
      <A2uiSurface
        {...args}
        surface={surfaces[args.surface.id]!}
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
};

const meta = {
  title: "Components/Agents/A2uiSurface",
  component: A2uiSurface,
  parameters: { spec },
  args: { surface: a2uiSurfaceFixture },
  render: (args) => <Editing {...args} />,
} satisfies Meta<typeof A2uiSurface>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BookingForm: Story = {};

export const TemplateList: Story = { args: { surface: a2uiTimesFixture } };

export const Controls: Story = {
  parameters: { ready: ".culmen-date-picker" },
  args: { surface: a2uiControlsFixture },
};

export const CulmenFields: Story = {
  args: { catalogs: { ...a2uiCatalogs, ...culmenCatalogs }, surface: a2uiDeliveryFixture },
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

const app: ArtifactRow = {
  id: "app",
  title: "Delivery form",
  kind: "Form",
  versions: [{ version: 1 }],
};

const loadSource = () => import("@culmen/core/adapters/a2ui-source");

const Keeping = (args: A2uiSurfaceProps) => {
  const [data, setData] = useState(args.surface.data);
  const [page, setPage] = useState<string>();
  const [shown, setShown] = useState<string | null>("app");
  const surface = { ...args.surface, data };
  const keep = async () => {
    const [{ a2uiSource }, specs] = await Promise.all([loadSource(), loadA2uiSpecs(surface)]);
    setPage(a2uiSource(surface, { framework: "react", specs }).code);
    setShown("page");
  };
  const items =
    page === undefined
      ? [app]
      : [app, { ...app, id: "page", title: "DeliveryPage.tsx", kind: "code" }];
  return (
    <div
      style={{
        inlineSize: "min(40rem, calc(100vw - 2rem))",
        blockSize: "26rem",
        boxSizing: "border-box",
        border: "var(--culmen-border-width-hairline) solid var(--culmen-color-border-default)",
        borderRadius: "var(--culmen-radius-control)",
        overflow: "hidden",
      }}
    >
      <ArtifactPanel
        items={items}
        value={shown}
        onValueChange={setShown}
        actions={shown === "app" ? [{ value: "keep", label: "Keep as page" }] : []}
        onAction={() => void keep()}
      >
        {shown === "app" ? (
          <A2uiSurface
            {...args}
            surface={surface}
            onDataChange={(path, value) => setData((now) => writeA2uiData(now, path, value))}
          />
        ) : (
          <CodeBlock language="tsx" code={page ?? ""} />
        )}
      </ArtifactPanel>
    </div>
  );
};

export const KeepAsPage: Story = {
  args: { catalogs: { ...a2uiCatalogs, ...culmenCatalogs }, surface: a2uiDeliveryFixture },
  render: (args) => <Keeping {...args} />,
};
