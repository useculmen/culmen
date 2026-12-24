import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/flow-walkthrough.css";
import "@culmen/css/heading.css";
import "@culmen/css/password-field.css";
import "@culmen/css/radio-group.css";
import "@culmen/css/text-field.css";
import spec from "@culmen/core/specs/flow-walkthrough";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { Heading } from "../heading/heading.tsx";
import { PasswordField } from "../password-field/password-field.tsx";
import { RadioGroup } from "../radio-group/radio-group.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { FlowWalkthrough } from "./flow-walkthrough.tsx";
import type { FlowStep } from "./types.ts";

const steps: FlowStep[] = [
  {
    id: "sign-up",
    stage: "Registration",
    title: "Create an account",
    description: "A name, an email address and a password. Nothing else yet.",
  },
  {
    id: "workspace",
    stage: "Onboarding",
    title: "Set up a workspace",
    description: "They say what it is for, so it does not start empty.",
  },
  {
    id: "plan",
    stage: "Billing",
    title: "Pick a plan",
    description: "Free goes straight in. Pro asks for a card first.",
    next: [
      { to: "home", label: "Free" },
      { to: "pay", label: "Pro" },
    ],
  },
  {
    id: "pay",
    stage: "Billing",
    title: "Pay for Pro",
    description: "A declined card leads back to the plans, and nothing is lost.",
    next: [
      { to: "home", label: "Paid" },
      { to: "plan", label: "Card declined" },
    ],
  },
  {
    id: "home",
    stage: "Everyday use",
    title: "Use the app",
    description: "The workspace is ready, with the first tasks in it.",
  },
  {
    id: "signed-out",
    stage: "Sign out",
    title: "Sign out",
    description: "Their work is saved, and one press signs them back in.",
  },
];

const screens: Record<string, () => ReactNode> = {
  "sign-up": () => (
    <>
      <TextField label="Name" defaultValue="Ada Reyes" />
      <TextField label="Email" defaultValue="ada@example.com" />
      <PasswordField label="Password" defaultValue="correct horse" />
      <Button>Create account</Button>
    </>
  ),
  workspace: () => (
    <>
      <TextField label="Workspace name" defaultValue="Reyes Studio" />
      <RadioGroup
        label="What is it for?"
        defaultValue="clients"
        items={[
          { value: "clients", label: "Client work" },
          { value: "team", label: "Team projects" },
        ]}
      />
      <Button>Continue</Button>
    </>
  ),
  plan: () => (
    <>
      <RadioGroup
        label="Plan"
        defaultValue="pro"
        items={[
          { value: "free", label: "Free, for three people" },
          { value: "pro", label: "Pro, $12 a month" },
        ]}
      />
      <Button>Choose plan</Button>
    </>
  ),
  pay: () => (
    <>
      <TextField label="Card number" defaultValue="4242 4242 4242 4242" />
      <TextField label="Expires" defaultValue="08/29" />
      <Button>Pay $12</Button>
    </>
  ),
  home: () => (
    <>
      <div>
        <Badge variant="accent">2 of 3 done</Badge>
      </div>
      <Checkbox defaultChecked>Create a workspace</Checkbox>
      <Checkbox defaultChecked>Pick a plan</Checkbox>
      <Checkbox>Add your first client</Checkbox>
      <Button variant="outline">Sign out</Button>
    </>
  ),
  "signed-out": () => <Button>Sign in again</Button>,
};

const drawScreen = (step: FlowStep) => (
  <div style={{ display: "grid", gap: "1rem", padding: "1.25rem" }}>
    <Heading level={3} size="sm">
      {step.title}
    </Heading>
    {screens[step.id]?.()}
  </div>
);

const meta = {
  title: "Components/Data display/FlowWalkthrough",
  component: FlowWalkthrough,
  parameters: {
    spec,
    layout: "fullscreen",
    screenshot: { width: 1200, height: 860 },
    phoneHeight: 896,
  },
  args: { "aria-label": "How Acme works", steps },
} satisfies Meta<typeof FlowWalkthrough>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = { args: { children: drawScreen } };

export const AtABranch: Story = { args: { children: drawScreen, defaultStep: "plan" } };

const picture = (rows: readonly number[]) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><path fill="#eef1f6" d="M0 0h640v400H0z"/><path fill="#c9d2e3" d="M0 0h150v400H0z"/>${rows
      .map((width, row) => `<path fill="#8796b5" d="M190 ${50 + row * 60}h${width}v24H190z"/>`)
      .join("")}</svg>`,
  )}`;

export const Pictures: Story = {
  args: {
    "aria-label": "How an order is refunded",
    shape: "landscape",
    steps: [
      {
        id: "find",
        title: "Find the order",
        image: picture([400, 360, 380, 340]),
        alt: "A list of orders",
      },
      {
        id: "check",
        title: "Check the reason",
        image: picture([200, 400, 400, 120]),
        alt: "An order with its messages",
        next: [
          { to: "refund", label: "Approve" },
          { to: "find", label: "Turn down" },
        ],
      },
      {
        id: "refund",
        title: "Send the refund",
        image: picture([260, 160]),
        alt: "The refund amount",
      },
    ],
  },
};

const step = (stage: string, id: string, title: string, ...ways: string[]): FlowStep => ({
  id,
  stage,
  title,
  ...(ways.length > 0 && {
    next: ways.map((way) => {
      const [to = "", label] = way.split(": ");
      return label ? { to, label } : { to };
    }),
  }),
});

export const LongFlow: Story = {
  args: {
    steps: [
      step("Arrive", "open", "Open the site", "join: New here", "login: Has an account"),
      step("Arrive", "login", "Sign in", "home: Signed in", "reset: Forgot password"),
      step("Arrive", "reset", "Reset the password", "login"),
      step("Registration", "join", "Create an account"),
      step("Registration", "code", "Confirm the email", "who: Confirmed", "resend: Code expired"),
      step("Registration", "resend", "Send a new code", "code"),
      step("Onboarding", "who", "Who is it for?", "solo: Just me", "team: My team"),
      step("Onboarding", "solo", "Pick a template", "trial"),
      step("Onboarding", "team", "Name the team"),
      step("Onboarding", "invite", "Invite people", "trial"),
      step("Billing", "trial", "Start the trial", "home: Try it first", "plans: Buy now"),
      step("Billing", "plans", "Pick a plan"),
      step("Billing", "card", "Pay", "paid: Paid", "bank: Bank check", "declined: Declined"),
      step("Billing", "paid", "Receipt", "home"),
      step("Billing", "bank", "Bank check", "paid"),
      step("Billing", "declined", "Card declined", "card: Try again"),
      step("Everyday use", "home", "Home", "project: Open", "settings: Settings", "bye: Sign out"),
      step("Everyday use", "project", "A project", "home: Back"),
      step("Account", "settings", "Settings", "cancel: Cancel plan"),
      step("Account", "cancel", "Cancel the plan", "home: Keep it", "export: Go ahead"),
      step("Account", "export", "Take the data"),
      step("Sign out", "bye", "Signed out"),
    ],
  },
};
