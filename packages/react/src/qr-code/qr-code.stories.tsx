import "@culmen/css/link.css";
import "@culmen/css/qr-code.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import spec from "@culmen/core/specs/qr-code";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Link } from "../link/link.tsx";
import { QrCode } from "./qr-code.tsx";

const logo =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='6' fill='%235b4bd6'/%3E%3Cpath d='M7 13l3.5 3.5L17 9' fill='none' stroke='white' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E";

const meta = {
  title: "Components/Data display/QrCode",
  component: QrCode,
  parameters: { spec },
  args: {
    value: "https://example.com/invite/7f3a",
    label: "QR code that opens your invitation",
  },
} satisfies Meta<typeof QrCode>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithLogo: Story = { args: { logo } };

export const WithALink: Story = {
  render: (args) => (
    <div className="culmen-stack" data-gap="3" data-align="start">
      <p className="culmen-text">Scan the code to join on your phone.</p>
      <QrCode {...args} />
      <Link href={args.value}>Join on this device</Link>
    </div>
  ),
};

export const SetupKey: Story = {
  args: {
    value:
      "otpauth://totp/Example:ada@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Example&algorithm=SHA1&digits=6&period=30",
    label: "QR code that adds this account to your authenticator app",
  },
  render: (args) => (
    <div className="culmen-stack" data-gap="3" data-align="start">
      <QrCode {...args} />
      <p className="culmen-text">
        Or enter this key: <strong>JBSW Y3DP EHPK 3PXP</strong>
      </p>
    </div>
  ),
};
