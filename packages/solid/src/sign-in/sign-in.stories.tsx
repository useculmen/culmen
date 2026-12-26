import "@culmen/css/sign-in.css";
import {
  sampleEmailFirst,
  sampleProviders,
  sampleSignIn,
  signInEmail,
} from "@culmen/conformance/samples/sign-in";
import spec from "@culmen/core/specs/sign-in";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { SignIn } from "./sign-in.tsx";

const meta = {
  title: "Components/Forms/SignIn",
  component: SignIn,
  parameters: { spec },
  args: { title: "Sign in to Acme" },
  render: (args) => (
    <div style={{ "inline-size": "min(24rem, 100vw - 2rem)" }}>
      <SignIn {...args} />
    </div>
  ),
} satisfies Meta<typeof SignIn>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OneScreen: Story = {
  args: { onPassword: sampleSignIn.onPassword, remember: true, forgotHref: "#forgot" },
};

export const EmailFirst: Story = {
  args: { ...sampleEmailFirst, description: "Use your work email." },
};

export const PasswordStep: Story = {
  args: { ...sampleEmailFirst, defaultStep: "password", defaultEmail: signInEmail },
};

export const CodeStep: Story = {
  args: {
    ...sampleEmailFirst,
    defaultEmail: signInEmail,
    defaultAnswer: { status: "next", step: "code", sentTo: signInEmail, resendAfter: 120 },
  },
};

export const WrongPassword: Story = {
  args: {
    onPassword: sampleSignIn.onPassword,
    defaultEmail: signInEmail,
    defaultAnswer: { status: "failed" },
  },
};

export const WrongCode: Story = {
  args: {
    ...sampleEmailFirst,
    defaultEmail: signInEmail,
    defaultStep: "code",
    defaultAnswer: { status: "failed" },
  },
};

export const TooManyTries: Story = {
  args: {
    onPassword: sampleSignIn.onPassword,
    defaultEmail: signInEmail,
    defaultAnswer: { status: "failed", retryAfter: 120 },
  },
};

export const WithProviders: Story = {
  args: { ...sampleSignIn, providers: sampleProviders, onProvider: () => {} },
};

export const PasskeyOnly: Story = { args: { passkey: sampleSignIn.passkey } };
