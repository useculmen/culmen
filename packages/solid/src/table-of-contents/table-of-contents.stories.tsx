import "@culmen/css/markdown.css";
import "@culmen/css/prose.css";
import "@culmen/css/table-of-contents.css";
import {
  guideItems,
  guideReport,
  guideSections,
  guideWidth,
} from "@culmen/conformance/samples/guide";
import { headingItems, type TocItem } from "@culmen/core";
import spec from "@culmen/core/specs/table-of-contents";
import type { JSX } from "@solidjs/web";
import { createSignal, For, onSettled } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Markdown } from "../markdown/markdown.tsx";
import { Prose } from "../prose/prose.tsx";
import { TableOfContents } from "./table-of-contents.tsx";

const Beside = (props: { contents: JSX.Element; name: string; children: JSX.Element }) => (
  <div
    style={{
      display: "flex",
      "flex-wrap": "wrap",
      gap: "1.5rem",
      "align-items": "start",
      "inline-size": guideWidth,
    }}
  >
    <div style={{ flex: "1 1 11rem" }}>{props.contents}</div>
    <div
      role="region"
      aria-label={props.name}
      tabindex="0"
      style={{ flex: "3 1 16rem", "block-size": "22rem", "overflow-y": "auto" }}
    >
      {props.children}
    </div>
  </div>
);

const meta = {
  title: "Components/Navigation/TableOfContents",
  component: TableOfContents,
  parameters: { spec, screenshot: { width: 800, height: 440 }, phoneHeight: 760 },
  args: { items: guideItems("guide") },
} satisfies Meta<typeof TableOfContents>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BesideAPanel: Story = {
  render: (args) => (
    <Beside name="Guide" contents={<TableOfContents {...args} />}>
      <Prose>
        <For each={guideSections("guide")} keyed={({ id }) => id}>
          {(section) => (
            <>
              {section().level === 1 ? (
                <h2 id={section().id}>{section().label}</h2>
              ) : (
                <h3 id={section().id}>{section().label}</h3>
              )}
              <For each={section().text} keyed={false}>
                {(text) => <p>{text()}</p>}
              </For>
            </>
          )}
        </For>
      </Prose>
    </Beside>
  ),
};

export const FromMarkdown: Story = {
  args: { items: [] },
  render: () => {
    let report!: HTMLDivElement;
    const [items, setItems] = createSignal<TocItem[]>([]);
    onSettled(() => {
      setItems(headingItems(report));
    });
    return (
      <Beside name="Report" contents={<TableOfContents items={items()} />}>
        <Markdown ref={report} headingIds="report">
          {guideReport}
        </Markdown>
      </Beside>
    );
  },
};
