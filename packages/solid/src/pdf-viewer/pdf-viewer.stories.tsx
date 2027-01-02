import "@culmen/css/hover-card.css";
import "@culmen/css/inline-citation.css";
import "@culmen/css/pdf-viewer.css";
import "@culmen/css/text.css";
import {
  agreement,
  agreementAnswer,
  agreementMarks,
  loadPdfLibrary,
} from "@culmen/conformance/samples/pdf";
import spec from "@culmen/core/specs/pdf-viewer";
import { createSignal, For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { InlineCitation } from "../inline-citation/inline-citation.tsx";
import { Text } from "../text/text.tsx";
import { PdfViewer } from "./pdf-viewer.tsx";

const width = "min(40rem, calc(100vw - 2rem))";

const meta = {
  title: "Components/Data display/PdfViewer",
  component: PdfViewer,
  parameters: {
    spec,
    ready: ".culmen-pdf-viewer__link",
    screenshot: { width: 960, height: 640 },
    phoneHeight: 640,
  },
  args: { fileName: "agreement.pdf", src: agreement(), library: loadPdfLibrary },
  render: (args) => (
    <div style={{ width }}>
      <PdfViewer {...args} />
    </div>
  ),
} satisfies Meta<typeof PdfViewer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const FromACitation: Story = {
  args: { marks: agreementMarks },
  parameters: { ready: ".culmen-pdf-viewer__mark[data-current]" },
  render: (args) => {
    const [mark, setMark] = createSignal<string | null>("credit");
    return (
      <div style={{ width, display: "grid", gap: "1rem" }}>
        <Text>
          <For each={agreementAnswer}>
            {({ text, source }, index) => (
              <>
                {text}{" "}
                <InlineCitation
                  href={`#${source.id}`}
                  aria-label={`Source ${index() + 1}: ${source.title}`}
                  source={source}
                  onClick={(event) => {
                    event.preventDefault();
                    setMark(source.id);
                  }}
                >
                  {index() + 1}
                </InlineCitation>{" "}
              </>
            )}
          </For>
        </Text>
        <PdfViewer {...args} mark={mark()} onMarkChange={setMark} />
      </div>
    );
  },
};
