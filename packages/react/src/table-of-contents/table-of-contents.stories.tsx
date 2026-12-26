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
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Markdown } from "../markdown/markdown.tsx";
import { Prose } from "../prose/prose.tsx";
import { TableOfContents } from "./table-of-contents.tsx";

const Beside = ({
  contents,
  name,
  children,
}: {
  contents: ReactNode;
  name: string;
  children: ReactNode;
}) => (
  <div
    style={{
      display: "flex",
      flexWrap: "wrap",
      gap: "1.5rem",
      alignItems: "start",
      inlineSize: guideWidth,
    }}
  >
    <div style={{ flex: "1 1 11rem" }}>{contents}</div>
    <div
      role="region"
      aria-label={name}
      tabIndex={0}
      style={{ flex: "3 1 16rem", blockSize: "22rem", overflowY: "auto" }}
    >
      {children}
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
        {guideSections("guide").map(({ id, label, level, text }) => (
          <Fragment key={id}>
            {level === 1 ? <h2 id={id}>{label}</h2> : <h3 id={id}>{label}</h3>}
            {text.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </Fragment>
        ))}
      </Prose>
    </Beside>
  ),
};

function Report() {
  const report = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<TocItem[]>([]);
  useEffect(() => setItems(headingItems(report.current!)), []);
  return (
    <Beside name="Report" contents={<TableOfContents items={items} />}>
      <Markdown ref={report} headingIds="report">
        {guideReport}
      </Markdown>
    </Beside>
  );
}

export const FromMarkdown: Story = { args: { items: [] }, render: () => <Report /> };
