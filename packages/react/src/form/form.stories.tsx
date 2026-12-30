import "@culmen/css/approval-request.css";
import "@culmen/css/change-review.css";
import "@culmen/css/date-picker.css";
import "@culmen/css/date-range-picker.css";
import "@culmen/css/date-time-field.css";
import "@culmen/css/dialog.css";
import "@culmen/css/drawer.css";
import "@culmen/css/file-upload.css";
import "@culmen/css/form.css";
import "@culmen/css/number-field.css";
import "@culmen/css/password-field.css";
import "@culmen/css/select.css";
import "@culmen/css/toggle.css";
import {
  checkTask,
  contactFields,
  leaveFields,
  leaveStart,
  leaveSteps,
  memberConflict,
  memberFields,
  memberStart,
  roundFields,
  roundStart,
  serverFields,
  serverStart,
  settingFields,
  settingStart,
  taskFields,
  taskStart,
  tripFields,
  tripStart,
} from "@culmen/conformance/samples/app-form";
import { eventFields, openSharedForm } from "@culmen/conformance/samples/shared-form";
import { createOperator, type Operator } from "@culmen/core/engines/bridge";
import spec from "@culmen/core/specs/form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { fn } from "storybook/test";
import { createScreenStore, useScreen } from "../blocks/screen-store.ts";
import { ChangeReview } from "../change-review/change-review.tsx";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { DateRangePicker } from "../date-range-picker/date-range-picker.tsx";
import { DateTimeField } from "../date-time-field/date-time-field.tsx";
import { Dialog } from "../dialog/index.ts";
import { Drawer } from "../drawer/index.ts";
import { FileUpload } from "../file-upload/file-upload.tsx";
import { NumberField } from "../number-field/number-field.tsx";
import { PasswordField } from "../password-field/password-field.tsx";
import { Select } from "../select/select.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { Form, type FormControls } from "./index.ts";

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 600));

const Column = ({ children }: { children: ReactNode }) => (
  <div style={{ inlineSize: "min(32rem, calc(100vw - 2rem))" }}>{children}</div>
);

const meta = {
  title: "Components/Forms/Form",
  component: Form,
  parameters: { spec, screenshot: { width: 640, height: 720 } },
  args: {
    title: "Contact us",
    description: "We answer by email within a day.",
    fields: contactFields,
    submitLabel: "Send",
    onSave: fn(pause),
  },
  render: (args) => (
    <Column>
      <Form {...args} />
    </Column>
  ),
} satisfies Meta<typeof Form>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const ServerErrors: Story = {
  args: {
    errors: [
      { field: "email", message: "This address bounced. Check it for a typo." },
      { message: "Your message was not sent." },
    ],
  },
};

export const SavesOnChange: Story = {
  args: {
    title: "Workspace",
    description: "Changes are saved as you make them.",
    fields: settingFields,
    defaultValues: settingStart,
    saveOn: "change",
  },
};

function ConflictingMember({ saveOn }: { saveOn: "submit" | "change" }) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      const name = form.current!.querySelector<HTMLInputElement>('[name="name"]')!;
      name.value = "Ada Okafor-Lind";
      name.dispatchEvent(new InputEvent("input", { bubbles: true }));
      form.current!.requestSubmit();
    });
    return () => clearTimeout(timer);
  }, []);
  return (
    <Form
      ref={form}
      title="Member"
      fields={memberFields}
      defaultValues={memberStart}
      submitLabel="Save member"
      saveOn={saveOn}
      onSave={() => pause().then(() => memberConflict)}
    />
  );
}

export const Conflict: Story = {
  parameters: { ready: ".culmen-form__theirs" },
  render: () => (
    <Column>
      <ConflictingMember saveOn="submit" />
    </Column>
  ),
};

export const ConflictOnChange: Story = {
  parameters: { ready: ".culmen-form__theirs" },
  render: () => (
    <Column>
      <ConflictingMember saveOn="change" />
    </Column>
  ),
};

export const ListOfRows: Story = {
  parameters: { screenshot: { width: 640, height: 820 } },
  args: {
    title: "Plan a trip",
    description: undefined,
    fields: tripFields,
    defaultValues: tripStart,
    submitLabel: "Save trip",
  },
};

const roundControls: FormControls<typeof roundFields> = {
  "stops.city": (control) => <TextField {...control} />,
  "stops.night": ({ label, value, disabled, onValueChange }) => (
    <Toggle variant="outline" pressed={value} disabled={disabled} onPressedChange={onValueChange}>
      {label}
    </Toggle>
  ),
};

export const ControlsInRows: Story = {
  render: ({ onSave }) => (
    <Column>
      <Form
        title="Plan a round"
        fields={roundFields}
        defaultValues={roundStart}
        submitLabel="Save round"
        controls={roundControls}
        onSave={onSave}
      />
    </Column>
  ),
};

const serverControls: FormControls<typeof serverFields> = {
  label: (control) => <TextField {...control} autoComplete="off" spellCheck={false} />,
  region: (control) => <Select {...control} />,
  storage: (control) => <NumberField {...control} step={10} locale="en-US" />,
  starts: (control) => (
    <DateTimeField {...control} locale="en-US" timeZone="UTC" today="2026-10-09" />
  ),
  secret: (control) => <PasswordField {...control} autoComplete="new-password" />,
};

export const RicherControls: Story = {
  render: ({ onSave }) => (
    <Column>
      <Form
        title="Rent a server"
        fields={serverFields}
        defaultValues={serverStart}
        submitLabel="Rent it"
        controls={serverControls}
        onSave={onSave}
      />
    </Column>
  ),
};

const leaveControls: FormControls<typeof leaveFields> = {
  leave: (control) => (
    <DateRangePicker {...control} locale="en-US" today="2026-10-09" defaultMonth="2026-10" />
  ),
  documents: (control) => <FileUpload {...control} accept={[".pdf", "image/*"]} multiple />,
};

interface LeaveRequestProps {
  step?: number;
  errors?: { field: "leave" | "cover"; message: string }[];
  operator?: Operator | undefined;
}

function LeaveRequest({ step = 0, errors, operator }: LeaveRequestProps) {
  return (
    <Form
      aria-label="Leave request"
      fields={leaveFields}
      steps={leaveSteps}
      defaultStep={step}
      defaultValues={errors ? {} : leaveStart}
      errors={errors}
      submitLabel="Send request"
      operator={operator}
      actionNoun="Request"
      controls={leaveControls}
      onSave={pause}
    />
  );
}

export const Steps: Story = {
  render: () => (
    <Column>
      <LeaveRequest />
    </Column>
  ),
};

export const StepWithErrors: Story = {
  parameters: { screenshot: { width: 640, height: 960 } },
  render: () => (
    <Column>
      <LeaveRequest
        step={1}
        errors={[
          { field: "leave", message: "Choose the first and last day of your leave" },
          { field: "cover", message: "Say who covers your work" },
        ]}
      />
    </Column>
  ),
};

export const Review: Story = {
  render: () => (
    <Column>
      <LeaveRequest step={2} />
    </Column>
  ),
};

const taskControls: FormControls<typeof taskFields> = {
  start: (control) => <DatePicker {...control} locale="en-US" />,
  end: (control) => <DatePicker {...control} locale="en-US" />,
};

interface TaskFormProps {
  body: (fields: ReactNode) => ReactNode;
  actions: ReactNode;
}

function TaskForm({ body, actions }: TaskFormProps) {
  return (
    <Form.Root
      fields={taskFields}
      defaultValues={taskStart}
      check={checkTask}
      controls={taskControls}
      onSave={pause}
    >
      {body(
        <>
          <Form.Problems />
          <Form.Fields />
        </>,
      )}
      {actions}
    </Form.Root>
  );
}

export const InDialog: Story = {
  render: () => (
    <Dialog.Root defaultOpen>
      <Dialog.Trigger>New task</Dialog.Trigger>
      <Dialog.Content size="sm">
        <Dialog.Title>New task</Dialog.Title>
        <TaskForm
          body={(fields) => <Dialog.Body>{fields}</Dialog.Body>}
          actions={
            <Dialog.Actions>
              <Dialog.Close variant="outline">Cancel</Dialog.Close>
              <Form.Submit>Add task</Form.Submit>
            </Dialog.Actions>
          }
        />
      </Dialog.Content>
    </Dialog.Root>
  ),
};

export const InDrawer: Story = {
  parameters: { screenshot: { width: 900, height: 720 } },
  render: () => (
    <Drawer.Root side="right" defaultOpen>
      <Drawer.Trigger>Edit task</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Header>
          <Drawer.Title>Edit task</Drawer.Title>
        </Drawer.Header>
        <TaskForm
          body={(fields) => <Drawer.Body>{fields}</Drawer.Body>}
          actions={
            <Drawer.Footer>
              <Drawer.Close variant="outline">Cancel</Drawer.Close>
              <Form.Submit />
            </Drawer.Footer>
          }
        />
      </Drawer.Content>
    </Drawer.Root>
  ),
};

function RequestForAgents() {
  const [store] = useState(() => createScreenStore<{ operator?: Operator }>({}));
  const operator = useScreen(store, () => store.get().operator);
  useEffect(() => {
    const made = createOperator({ allow: ({ confirm }) => confirm === undefined });
    store.set({ operator: made });
    return made.destroy;
  }, [store]);
  return (
    <Column>
      {operator && <ChangeReview staged={operator.changes} />}
      <LeaveRequest operator={operator} />
    </Column>
  );
}

export const WithOperator: Story = {
  render: () => <RequestForAgents />,
};

function SharedForm() {
  const [{ you }] = useState(openSharedForm);
  const answers = useSyncExternalStore(you.subscribe, you.read, you.read);
  return (
    <Column>
      <Form
        title="Plan the event"
        fields={eventFields}
        values={answers}
        people={you.people}
        onValuesChange={you.answer}
        onSave={fn()}
      />
    </Column>
  );
}

export const EditedTogether: Story = {
  parameters: { screenshot: { width: 640, height: 820 } },
  render: () => <SharedForm />,
};
