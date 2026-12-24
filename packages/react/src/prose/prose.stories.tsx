import "@culmen/css/alert.css";
import "@culmen/css/code-block.css";
import "@culmen/css/prose.css";
import spec from "@culmen/core/specs/prose";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Alert } from "../alert/index.ts";
import { CodeBlock } from "../code-block/code-block.tsx";
import { Prose } from "./prose.tsx";
import type { ProseProps } from "./types.ts";

const columnWidth = "min(40rem, 100vi - 2rem)";

const drawing = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 160"><rect width="640" height="160" fill="#dfe5f2"/><path d="M40 120h80V90h160V60h320" fill="none" stroke="#3f5bb5" stroke-width="6"/></svg>',
)}`;

const Guide = (props: ProseProps) => (
  <Prose {...props}>
    <h1>Moving uploads to the new client</h1>
    <p>
      The upload client now retries a failed request on its own. This page explains what changed and
      what your team has to do. Most apps need one small edit.
    </p>
    <h2>What changed</h2>
    <p>
      The old client gave up after the first network error. The new one waits and tries again, up to{" "}
      <code>3</code> times, and only for errors that are <strong>safe to repeat</strong>.
    </p>
    <ul>
      <li>
        Network errors and <code>5xx</code> answers are retried.
      </li>
      <li>
        The wait follows the <a href="#retry-after">Retry-After</a> header.
      </li>
    </ul>
    <h3>Before you switch</h3>
    <ol>
      <li>Check that your server accepts the same upload twice.</li>
      <li>
        Press <kbd>R</kbd> in the console to replay an upload.
      </li>
    </ol>
    <blockquote>
      <p>If you are not sure, leave retries off for a week.</p>
      <p>Nothing is lost by waiting.</p>
    </blockquote>
    <h2>How long it waits</h2>
    <figure>
      <img src={drawing} alt="The wait doubles with each try" />
      <figcaption>The wait doubles with each try.</figcaption>
    </figure>
    <table>
      <thead>
        <tr>
          <th>Try</th>
          <th>Wait</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>1</td>
          <td>1 second</td>
        </tr>
        <tr>
          <td>2</td>
          <td>2 seconds</td>
        </tr>
      </tbody>
    </table>
    <dl>
      <dt>Retry</dt>
      <dd>The same request, sent again.</dd>
      <dt>Wait</dt>
      <dd>The time between two tries.</dd>
    </dl>
    <details>
      <summary>Can I turn it off?</summary>
      <p>Yes. Set the number of retries to zero.</p>
    </details>
  </Prose>
);

const meta = {
  title: "Foundations/Prose",
  component: Prose,
  parameters: { spec, layout: "padded" },
  render: (args) => (
    <div style={{ inlineSize: columnWidth }}>
      <Guide {...args} />
    </div>
  ),
} satisfies Meta<typeof Prose>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const ReadingSize: Story = {
  args: { size: "lg" },
  parameters: { screenshot: { width: 720, height: 1400 }, phoneHeight: 1400 },
};

export const HtmlFromAnApp: Story = {
  args: {
    dangerouslySetInnerHTML: {
      __html:
        "<h2>Release notes</h2><p>Uploads are more reliable.</p><ul><li>Three tries</li><li>A clear message when all of them fail</li></ul>",
    },
  },
  render: (args) => (
    <div style={{ inlineSize: columnWidth }}>
      <Prose {...args} />
    </div>
  ),
};

export const WithComponents: Story = {
  args: { size: "lg" },
  render: (args) => (
    <div style={{ inlineSize: columnWidth }}>
      <Prose {...args}>
        <h2>Turn on retries</h2>
        <p>Set the number of tries when you create the client.</p>
        <CodeBlock language="ts" code={"const client = createUploads({ retries: 3 });"} />
        <Alert
          variant="warning"
          title="Check your server first"
          description="It must accept the same upload twice."
        />
        <p>Then send a file and watch the log.</p>
      </Prose>
    </div>
  ),
};
