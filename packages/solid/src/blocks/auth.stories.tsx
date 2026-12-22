import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/field.css";
import "@culmen/css/password-field.css";
import "@culmen/css/text-field.css";
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Card } from "../card/card.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { PasswordField } from "../password-field/password-field.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { withIcons } from "../story-support/icons.tsx";

const stack = { display: "grid", gap: "1rem" };

const page = (children: JSX.Element) => (
  <div
    style={{
      display: "grid",
      "place-items": "center",
      "inline-size": "60rem",
      "block-size": "38rem",
      background: "var(--culmen-color-bg-canvas)",
      color: "var(--culmen-color-fg-default)",
      "font-family": "var(--culmen-font-family-text)",
    }}
  >
    {children}
  </div>
);

const LoginForm = () => (
  <form style={stack} onSubmit={(event) => event.preventDefault()}>
    <TextField label="Email" type="email" name="email" autocomplete="email" required />
    <PasswordField label="Password" name="password" required />
    <Checkbox name="remember">Keep me signed in</Checkbox>
    <Button type="submit">Sign in</Button>
    <Button type="button" variant="outline" startIcon="fingerprint">
      Sign in with a passkey
    </Button>
  </form>
);

const SignupForm = () => (
  <form style={stack} onSubmit={(event) => event.preventDefault()}>
    <TextField label="Name" name="name" autocomplete="name" required />
    <TextField label="Email" type="email" name="email" autocomplete="email" required />
    <PasswordField
      label="Password"
      name="password"
      autocomplete="new-password"
      description="At least 12 characters."
      required
    />
    <Checkbox name="terms" required>
      I agree to the terms
    </Checkbox>
    <Button type="submit">Create account</Button>
  </form>
);

const meta = {
  title: "Blocks/Sign in and sign up",
  decorators: [withIcons],
  parameters: {
    screenshot: { width: 1024, height: 640 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const SignInCard: Story = {
  render: () =>
    page(
      <Card.Root style={{ "inline-size": "24rem" }}>
        <Card.Header>
          <Card.Title>Sign in to Acme</Card.Title>
          <Card.Description>Use your work email.</Card.Description>
        </Card.Header>
        <Card.Content>
          <LoginForm />
        </Card.Content>
        <Card.Footer>
          New here? <a href="#">Create an account</a>
        </Card.Footer>
      </Card.Root>,
    ),
};

export const SignUpSplit: Story = {
  render: () => (
    <div
      style={{
        display: "grid",
        "grid-template-columns": "1fr 1fr",
        "inline-size": "60rem",
        "block-size": "38rem",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        "font-family": "var(--culmen-font-family-text)",
      }}
    >
      <div
        style={{
          display: "grid",
          "align-content": "end",
          padding: "2rem",
          background: "var(--culmen-color-accent-bg)",
          color: "var(--culmen-color-accent-fg)",
        }}
      >
        <strong>Acme</strong>
        <p>Plan, build and ship with your whole team in one place.</p>
      </div>
      <div style={{ display: "grid", "place-items": "center", padding: "2rem" }}>
        <div style={{ ...stack, "inline-size": "22rem" }}>
          <h1 style={{ margin: 0, "font-size": "var(--culmen-font-size-600)" }}>
            Create your account
          </h1>
          <SignupForm />
        </div>
      </div>
    </div>
  ),
};
