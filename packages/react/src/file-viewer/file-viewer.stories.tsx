import "@culmen/css/file-viewer.css";
import { csvFixture, htmlFixture, pdfFixture } from "@culmen/conformance/file-fixtures";
import { agreement, loadPdfLibrary } from "@culmen/conformance/samples/pdf";
import spec from "@culmen/core/specs/file-viewer";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { chartPicture } from "@culmen/conformance/samples/pictures";
import { FileViewer } from "./file-viewer.tsx";

const meta = {
  title: "Components/Data display/FileViewer",
  component: FileViewer,
  parameters: { spec },
  args: { fileName: "release-notes.md" },
  render: (args) => (
    <div style={{ width: "min(40rem, calc(100vw - 2rem))" }}>
      <FileViewer {...args} />
    </div>
  ),
} satisfies Meta<typeof FileViewer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Markdown: Story = {
  args: {
    text: "# Release notes for 2.4\n\n- Uploads stop retrying after three attempts and say why.\n- The sidebar keeps focus when it collapses.\n\n## Upgrade\n\nNo change is needed in your app.",
  },
};

export const Html: Story = { args: { fileName: "upload-report.html", text: htmlFixture } };

export const HtmlSource: Story = {
  args: { fileName: "upload-report.html", text: htmlFixture, view: "source" },
};

export const Pdf: Story = { args: { fileName: "upload-report.pdf", src: pdfFixture() } };

export const PdfInPdfViewer: Story = {
  args: { fileName: "agreement.pdf", src: agreement(), pdf: { library: loadPdfLibrary } },
  parameters: {
    ready: ".culmen-pdf-viewer__link",
    screenshot: { width: 960, height: 640 },
  },
};

export const Csv: Story = { args: { fileName: "uploads.csv", text: csvFixture } };

export const Code: Story = {
  args: {
    fileName: "retry.ts",
    text: "export const wait = (attempt: number) =>\n  new Promise((resolve) => setTimeout(resolve, 2 ** attempt * 100));\n",
  },
};

export const Image: Story = {
  args: { fileName: "failed-uploads.svg", src: chartPicture, alt: "Failed uploads per day" },
};

export const NoPreview: Story = {
  args: { fileName: "report.docx", src: "https://example.com/report.docx" },
};
