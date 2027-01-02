import "@culmen/css/question.css";
import spec from "@culmen/core/specs/question";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Question } from "./question.tsx";

const meta = {
  title: "Components/Agents/Question",
  component: Question,
  parameters: { spec },
  args: {
    question: "Which database should I set up?",
    options: [
      { value: "postgres", label: "Postgres", description: "Already runs in staging" },
      { value: "sqlite", label: "SQLite", description: "No server to manage" },
      { value: "later", label: "Decide later", description: "Keep the in-memory store for now" },
    ],
    onAnswer: fn(),
    onSkip: fn(),
  },
  render: (args) => (
    <div style={{ "inline-size": "24rem" }}>
      <Question {...args} />
    </div>
  ),
} satisfies Meta<typeof Question>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const SeveralAnswers: Story = {
  args: {
    question: "Which checks should run before each commit?",
    multiple: true,
    options: [
      { value: "format", label: "Format" },
      { value: "lint", label: "Lint" },
      { value: "types", label: "Type check" },
      { value: "tests", label: "Tests", description: "Only the tests the change affects" },
    ],
  },
};

export const OtherAndNote: Story = {
  args: { allowOther: true, allowNote: true },
};

export const Answered: Story = {
  args: { disabled: true },
};

export const ManyAnswers: Story = {
  args: {
    question: "Which region should the database run in?",
    options: [
      "Frankfurt",
      "Ireland",
      "London",
      "Mumbai",
      "Oregon",
      "Sao Paulo",
      "Singapore",
      "Sydney",
      "Tokyo",
      "Virginia",
    ].map((label) => ({ value: label, label })),
  },
};
