import "@culmen/css/button.css";
import "@culmen/css/calendar.css";
import "@culmen/css/card.css";
import "@culmen/css/date-range-picker.css";
import "@culmen/css/error-summary.css";
import "@culmen/css/field.css";
import "@culmen/css/file-upload.css";
import "@culmen/css/native-select.css";
import "@culmen/css/stepper.css";
import "@culmen/css/text-area.css";
import "@culmen/css/text-field.css";
import fileIconSprite from "@culmen/icons/files.svg?url";
import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Card } from "../card/card.tsx";
import { DateRangePicker } from "../date-range-picker/date-range-picker.tsx";
import { ErrorSummary } from "../error-summary/error-summary.tsx";
import { FileIconProvider } from "../file-icon/file-icon.tsx";
import { FileUpload } from "../file-upload/file-upload.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Stepper } from "../stepper/stepper.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { withIcons } from "../story-support/icons.tsx";

const steps = [{ label: "Your details" }, { label: "Dates" }, { label: "Review" }];

const stack = { display: "grid", gap: "1.25rem" };

const actions = (children: JSX.Element) => (
  <div style={{ display: "flex", "justify-content": "space-between", gap: "0.75rem" }}>
    {children}
  </div>
);

const page = (current: number, title: string, children: JSX.Element) => (
  <div
    style={{
      display: "grid",
      "justify-content": "center",
      "align-content": "start",
      "inline-size": "48rem",
      "block-size": "54rem",
      padding: "2rem",
      "box-sizing": "border-box",
      background: "var(--culmen-color-bg-canvas)",
      color: "var(--culmen-color-fg-default)",
      "font-family": "var(--culmen-font-family-text)",
    }}
  >
    <form
      novalidate
      style={{ ...stack, "inline-size": "32rem" }}
      onSubmit={(event) => event.preventDefault()}
    >
      <Stepper steps={steps} current={current} aria-label="Leave request" />
      <h1 style={{ margin: 0, "font-size": "var(--culmen-font-size-600)" }}>{title}</h1>
      {children}
    </form>
  </div>
);

const withFileIcons = (Story: () => JSX.Element) => (
  <FileIconProvider sprite={fileIconSprite}>{Story()}</FileIconProvider>
);

const answers = [
  ["Name", "Ada Okafor"],
  ["Team", "Platform"],
  ["Dates", "October 14 to October 22, 2026"],
  ["Cover", "Grace will cover the on-call rota."],
  ["Documents", "travel-booking.pdf"],
];

const meta = {
  title: "Blocks/Multi-step form",
  decorators: [withIcons, withFileIcons],
  parameters: {
    screenshot: { width: 800, height: 900 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const FormFirstStep: Story = {
  render: () =>
    page(
      0,
      "Your details",
      <>
        <TextField label="Full name" name="name" autocomplete="name" required />
        <TextField
          label="Work email"
          type="email"
          name="email"
          autocomplete="email"
          description="We send the decision here."
          required
        />
        <NativeSelect
          label="Team"
          name="team"
          placeholder="Choose a team"
          items={["Design", "Platform", "Support"]}
          required
        />
        {actions(
          <>
            <span />
            <Button type="submit" endIcon="arrow-right">
              Continue
            </Button>
          </>,
        )}
      </>,
    ),
};

export const FormStepWithErrors: Story = {
  render: () =>
    page(
      1,
      "Dates",
      <>
        <ErrorSummary
          autoFocus={false}
          errors={[
            { field: "from", message: "Choose the first and last day of your leave" },
            { field: "cover", message: "Say who covers your work" },
          ]}
        />
        <DateRangePicker
          label="Leave dates"
          startName="from"
          endName="to"
          locale="en-US"
          today="2026-10-09"
          defaultMonth="2026-10"
          required
          invalid
          error="Choose the first and last day of your leave."
        />
        <TextArea
          label="Cover"
          name="cover"
          description="Who picks up your work while you are away?"
          required
          invalid
          error="Say who covers your work."
        />
        <FileUpload
          label="Supporting documents"
          description="Optional. PDF or image, up to 5 MB each."
          accept={[".pdf", "image/*"]}
          multiple
        />
        {actions(
          <>
            <Button type="button" variant="outline" startIcon="arrow-left">
              Back
            </Button>
            <Button type="submit" endIcon="arrow-right">
              Continue
            </Button>
          </>,
        )}
      </>,
    ),
};

export const FormReview: Story = {
  render: () =>
    page(
      2,
      "Check your answers",
      <>
        <Card.Root>
          <Card.Content>
            <dl
              style={{
                display: "grid",
                "grid-template-columns": "8rem 1fr",
                gap: "0.75rem 1rem",
                margin: 0,
              }}
            >
              <For each={answers}>
                {([term, answer]) => (
                  <>
                    <dt style={{ color: "var(--culmen-color-fg-muted)" }}>{term}</dt>
                    <dd style={{ margin: 0 }}>{answer}</dd>
                  </>
                )}
              </For>
            </dl>
          </Card.Content>
        </Card.Root>
        {actions(
          <>
            <Button type="button" variant="outline" startIcon="arrow-left">
              Back
            </Button>
            <Button type="submit">Send request</Button>
          </>,
        )}
      </>,
    ),
};
