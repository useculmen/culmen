import "@culmen/css/navigation-menu.css";
import spec from "@culmen/core/specs/navigation-menu";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { NavigationMenu } from "./navigation-menu.tsx";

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
    <div style={{ "inline-size": "23rem", "block-size": "15rem" }}>
      <NavigationMenu.Root aria-label="Site" {...args}>
        <NavigationMenu.List>
          <NavigationMenu.Item value="products">
            <NavigationMenu.Trigger>Products</NavigationMenu.Trigger>
            <NavigationMenu.Content style={{ "--culmen-navigation-menu-panel-width": "21rem" }}>
              <For each={products}>
                {(item) => (
                  <NavigationMenu.Link href="#">
                    {item.label}
                    <NavigationMenu.Description>{item.description}</NavigationMenu.Description>
                  </NavigationMenu.Link>
                )}
              </For>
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
