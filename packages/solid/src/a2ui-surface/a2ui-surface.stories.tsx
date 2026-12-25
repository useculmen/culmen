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
import { createSignal, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { culmenCatalogs, loadA2uiSpecs } from "../a2ui-catalog/a2ui-catalog.tsx";
import { ArtifactPanel } from "../artifact-panel/artifact-panel.tsx";
import { CodeBlock } from "../code-block/code-block.tsx";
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

export const KeepAsPage: Story = {
  args: { catalogs: { ...a2uiCatalogs, ...culmenCatalogs }, surface: a2uiDeliveryFixture },
  render: (args) => {
    const app: ArtifactRow = {
      id: "app",
      title: "Delivery form",
      kind: "Form",
      versions: [{ version: 1 }],
    };
    const [data, setData] = createSignal(() => args.surface.data);
    const [page, setPage] = createSignal<string>();
    const [shown, setShown] = createSignal<string | null>("app");
    const surface = () => ({ ...args.surface, data: data() });
    const keep = async () => {
      const [{ a2uiSource }, specs] = await Promise.all([
        import("@culmen/core/adapters/a2ui-source"),
        loadA2uiSpecs(surface()),
      ]);
      setPage(a2uiSource(surface(), { framework: "solid", specs }).code);
      setShown("page");
    };
    const items = () =>
      page() === undefined
        ? [app]
        : [app, { ...app, id: "page", title: "DeliveryPage.tsx", kind: "code" }];
    return (
      <div
        style={{
          "inline-size": "min(40rem, calc(100vw - 2rem))",
          "block-size": "26rem",
          "box-sizing": "border-box",
          border: "var(--culmen-border-width-hairline) solid var(--culmen-color-border-default)",
          "border-radius": "var(--culmen-radius-control)",
          overflow: "hidden",
        }}
      >
        <ArtifactPanel
          items={items()}
          value={shown()}
          onValueChange={setShown}
          actions={shown() === "app" ? [{ value: "keep", label: "Keep as page" }] : []}
          onAction={() => void keep()}
        >
          <Show
            when={shown() === "app"}
            fallback={<CodeBlock language="tsx" code={page() ?? ""} />}
          >
            <A2uiSurface
              {...args}
              surface={surface()}
              onDataChange={(path, value) => setData((now) => writeA2uiData(now, path, value))}
            />
          </Show>
        </ArtifactPanel>
      </div>
    );
  },
};
