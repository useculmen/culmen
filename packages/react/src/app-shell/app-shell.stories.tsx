import "@culmen/css/app-shell.css";
import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/drawer.css";
import "@culmen/css/grid.css";
import "@culmen/css/heading.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/stack.css";
import "@culmen/css/tooltip.css";
import spec from "@culmen/core/specs/app-shell";
import type { CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "../badge/badge.tsx";
import { Card } from "../card/index.ts";
import { Grid } from "../grid/grid.tsx";
import { Heading } from "../heading/heading.tsx";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Sidebar } from "../sidebar/index.ts";
import { Stack } from "../stack/stack.tsx";
import { AppShell } from "./index.ts";

const meta = {
  title: "Components/Layout/AppShell",
  component: AppShell.Root,
  parameters: { spec },
  render: (args) => (
    <div style={{ inlineSize: "22rem", blockSize: "12rem", overflow: "auto" }}>
      <AppShell.Root {...args}>
        <AppShell.Header>
          <strong>Culmen</strong>
        </AppShell.Header>
        <AppShell.Main>
          <div style={{ padding: "1rem" }}>Welcome back. Your projects are below.</div>
        </AppShell.Main>
      </AppShell.Root>
    </div>
  ),
} satisfies Meta<typeof AppShell.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SingleColumn: Story = {};

export const HeaderWithActions: Story = {
  render: (args) => (
    <div style={{ inlineSize: "22rem", blockSize: "20rem", overflow: "auto" }}>
      <AppShell.Root {...args}>
        <AppShell.Header>
          <Stack direction="row" gap="2" align="center" justify="between" style={{ flex: 1 }}>
            <strong>Culmen</strong>
            <Stack direction="row" gap="1" align="center">
              <IconButton icon="search" aria-label="Search" />
              <IconButton icon="notification" aria-label="Notifications" />
            </Stack>
          </Stack>
        </AppShell.Header>
        <AppShell.Main>
          <Stack gap="4" style={{ padding: "1rem" }}>
            <Heading level={1} size="md">
              Dashboard
            </Heading>
            <Heading level={2} size="sm">
              Projects
            </Heading>
            <Grid columns="2" gap="3">
              <Card.Root>
                <Card.Header>
                  <Card.Title>Meridian</Card.Title>
                  <Card.Description>Design tokens</Card.Description>
                </Card.Header>
                <Card.Footer>
                  <Badge variant="success">Live</Badge>
                </Card.Footer>
              </Card.Root>
              <Card.Root>
                <Card.Header>
                  <Card.Title>Harbor</Card.Title>
                  <Card.Description>Docs site</Card.Description>
                </Card.Header>
                <Card.Footer>
                  <Badge variant="warning">Review</Badge>
                </Card.Footer>
              </Card.Root>
            </Grid>
          </Stack>
        </AppShell.Main>
      </AppShell.Root>
    </div>
  ),
};

export const LongContentScrolls: Story = {
  render: (args) => (
    <div style={{ inlineSize: "22rem", blockSize: "12rem", overflow: "auto" }}>
      <AppShell.Root {...args}>
        <AppShell.Header>
          <strong>Culmen</strong>
        </AppShell.Header>
        <AppShell.Main>
          <Stack gap="3" style={{ padding: "1rem" }}>
            <p>Release notes for version two.</p>
            <p>Every component now reads its colors from tokens and its spacing from the scale.</p>
            <p>Forms report errors in one summary and move focus to it after a failed submit.</p>
            <p>Dialogs, drawers and menus return focus to the control that opened them.</p>
            <p>The sticky header stays at the top while this column scrolls.</p>
          </Stack>
        </AppShell.Main>
      </AppShell.Root>
    </div>
  ),
};

export const WithSidebar: Story = {
  render: (args) => (
    <div style={{ inlineSize: "22rem", blockSize: "16rem", overflow: "auto" }}>
      <AppShell.Root {...args}>
        <AppShell.Header>
          <strong>Culmen</strong>
        </AppShell.Header>
        <Sidebar.Provider
          style={
            {
              "--culmen-sidebar-height": "13rem",
              "--culmen-sidebar-breakpoint": "20rem",
            } as CSSProperties
          }
        >
          <Sidebar.Root>
            <Sidebar.Content>
              <Sidebar.Group label="Workspace">
                <Sidebar.Menu>
                  <Sidebar.MenuItem>
                    <Sidebar.MenuLink href="#" icon={<Icon icon="home" decorative />} current>
                      Home
                    </Sidebar.MenuLink>
                  </Sidebar.MenuItem>
                  <Sidebar.MenuItem>
                    <Sidebar.MenuLink href="#" icon={<Icon icon="folder" decorative />}>
                      Projects
                    </Sidebar.MenuLink>
                  </Sidebar.MenuItem>
                  <Sidebar.MenuItem>
                    <Sidebar.MenuLink href="#" icon={<Icon icon="people" decorative />}>
                      Team
                    </Sidebar.MenuLink>
                  </Sidebar.MenuItem>
                </Sidebar.Menu>
              </Sidebar.Group>
            </Sidebar.Content>
          </Sidebar.Root>
          <Sidebar.Inset id="main" tabIndex={-1}>
            <Stack gap="3" style={{ padding: "1rem" }}>
              <Heading level={1} size="md">
                Home
              </Heading>
              <p>Welcome back.</p>
            </Stack>
          </Sidebar.Inset>
        </Sidebar.Provider>
      </AppShell.Root>
    </div>
  ),
};
