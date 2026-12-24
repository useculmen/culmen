import "@culmen/css/navigation-menu.css";
import spec from "@culmen/core/specs/navigation-menu";
import type { CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { NavigationMenu } from "./index.ts";

const products = [
  { label: "Analytics", description: "See how people use your app." },
  { label: "Automation", description: "Run work on a schedule." },
  { label: "Billing", description: "Plans, invoices and usage." },
  { label: "Security", description: "Single sign-on and audit logs." },
];

const meta = {
  title: "Components/Navigation/NavigationMenu",
  component: NavigationMenu.Root,
  parameters: { spec },
  render: (args) => (
    <div style={{ inlineSize: "23rem", blockSize: "15rem" }}>
      <NavigationMenu.Root aria-label="Site" {...args}>
        <NavigationMenu.List>
          <NavigationMenu.Item value="products">
            <NavigationMenu.Trigger>Products</NavigationMenu.Trigger>
            <NavigationMenu.Content
              style={{ "--culmen-navigation-menu-panel-width": "21rem" } as CSSProperties}
            >
              {products.map((item) => (
                <NavigationMenu.Link key={item.label} href="#">
                  {item.label}
                  <NavigationMenu.Description>{item.description}</NavigationMenu.Description>
                </NavigationMenu.Link>
              ))}
            </NavigationMenu.Content>
          </NavigationMenu.Item>
          <NavigationMenu.Item>
            <NavigationMenu.Link href="#" current>
              Docs
            </NavigationMenu.Link>
          </NavigationMenu.Item>
          <NavigationMenu.Item>
            <NavigationMenu.Link href="#">Pricing</NavigationMenu.Link>
          </NavigationMenu.Item>
        </NavigationMenu.List>
      </NavigationMenu.Root>
    </div>
  ),
} satisfies Meta<typeof NavigationMenu.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const ProductsOpen: Story = { args: { defaultValue: "products" } };

export const Vertical: Story = { args: { orientation: "vertical" } };
