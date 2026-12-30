import "@culmen/css/app-shell.css";
import "@culmen/css/breadcrumb.css";
import "@culmen/css/button.css";
import "@culmen/css/command-palette.css";
import "@culmen/css/job-tray.css";
import "@culmen/css/notification-center.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/split-view.css";
import "@culmen/css/toast.css";
import { agentIcon, moonIcon, packageIcon, peopleIcon, sunIcon } from "@culmen/icons";
import { browserStorage, urlFlag } from "@culmen/core/url-state";
import { AppShell } from "@culmen/solid/app-shell";
import { Breadcrumb } from "@culmen/solid/breadcrumb";
import { Button } from "@culmen/solid/button";
import { CommandPalette } from "@culmen/solid/command-palette";
import { Icon } from "@culmen/solid/icon";
import { JobTray } from "@culmen/solid/job-tray";
import { NotificationCenter } from "@culmen/solid/notification-center";
import { Sidebar } from "@culmen/solid/sidebar";
import { SplitView } from "@culmen/solid/split-view";
import { ThemeProvider, useTheme } from "@culmen/solid/theme";
import { Toaster } from "@culmen/solid/toast";
import { createUrlState } from "@culmen/solid/url-state";
import { createMemo, Match, Show, Switch, useContext } from "solid-js";
import { AssistantPanel } from "./assistant/panel.tsx";
import { DeskContext } from "./desk/context.ts";
import { DeskProvider } from "./desk/desk.tsx";
import { CustomerPage } from "./pages/customer.tsx";
import { CustomersPage } from "./pages/customers.tsx";
import { OrderPage } from "./pages/order.tsx";
import { OrdersPage } from "./pages/orders.tsx";
import { DeskHeader } from "./pages/title.tsx";

const sections = {
  orders: { label: "Orders", icon: packageIcon, pages: ["orders", "order"] },
  customers: { label: "Customers", icon: peopleIcon, pages: ["customers", "customer"] },
} as const;

const device = browserStorage("operations-desk");

type Section = keyof typeof sections;

function Navigation() {
  const { route, linkTo } = useContext(DeskContext);
  const { resolvedMode, setMode } = useTheme();
  const isDark = () => resolvedMode() === "dark";
  const link = (section: Section) => (
    <Sidebar.MenuItem>
      <Sidebar.MenuLink
        {...linkTo({ page: section })}
        icon={<Icon icon={sections[section].icon} decorative />}
        current={sections[section].pages.some((page) => page === route().page)}
      >
        {sections[section].label}
      </Sidebar.MenuLink>
    </Sidebar.MenuItem>
  );
  return (
    <Sidebar.Root aria-label="Main" collapsible="icon">
      <Sidebar.Content>
        <Sidebar.Group label="Operations desk">
          <Sidebar.Menu>
            {link("orders")}
            {link("customers")}
          </Sidebar.Menu>
        </Sidebar.Group>
      </Sidebar.Content>
      <Sidebar.Footer>
        <Sidebar.Menu>
          <Sidebar.MenuItem>
            <Sidebar.MenuButton
              icon={<Icon icon={isDark() ? sunIcon : moonIcon} decorative />}
              onClick={() => setMode(isDark() ? "light" : "dark")}
            >
              {isDark() ? "Use light mode" : "Use dark mode"}
            </Sidebar.MenuButton>
          </Sidebar.MenuItem>
        </Sidebar.Menu>
      </Sidebar.Footer>
    </Sidebar.Root>
  );
}

function Missing(props: { what: string }) {
  return (
    <div class="scroll">
      <DeskHeader
        title={`${props.what} not found`}
        description="The link may be old, or the sample data has changed since."
      />
    </div>
  );
}

function Desk() {
  const { route, go, linkTo, orders, customers, jobs, notifications } = useContext(DeskContext);
  const [isAssistantOpen, setAssistantOpen] = createUrlState("assistant", urlFlag, {
    source: device,
  });
  let assistantButton!: HTMLButtonElement;

  const openId = () => {
    const open = route();
    return "id" in open ? open.id : "";
  };
  const order = createMemo(() => (route().page === "order" ? orders.find(openId()) : undefined));
  const customer = createMemo(() =>
    route().page === "customer" ? customers.all().find(({ id }) => id === openId()) : undefined,
  );
  const section = (): Section =>
    sections.orders.pages.some((page) => page === route().page) ? "orders" : "customers";

  const findOrders = async (query: string) =>
    orders
      .all()
      .filter(({ id, customer: name }) =>
        `${id} ${name}`.toLowerCase().includes(query.trim().toLowerCase()),
      )
      .slice(0, 8)
      .map(({ id, customer: name }) => ({ value: `order/${id}`, label: `${id}, ${name}` }));

  return (
    <AppShell.Root>
      <Sidebar.Provider>
        <Navigation />
        <Sidebar.Inset id="main" tabindex="-1" class="page">
          <header class="bar">
            <Sidebar.Trigger />
            <Breadcrumb.Root class="grow">
              <Breadcrumb.Item {...linkTo({ page: section() })} current={!openId()}>
                {sections[section()].label}
              </Breadcrumb.Item>
              <Show when={openId()}>
                <Breadcrumb.Item current>{customer()?.name ?? openId()}</Breadcrumb.Item>
              </Show>
            </Breadcrumb.Root>
            <JobTray list={jobs} />
            <NotificationCenter
              items={notifications.items()}
              onReadChange={notifications.mark}
              onReadAll={notifications.readAll}
              onOpen={(id, { event }) => linkTo({ page: "order", id }).onClick(event)}
            />
            <Button
              ref={(element: HTMLButtonElement) => (assistantButton = element)}
              variant="outline"
              size="sm"
              startIcon={agentIcon}
              aria-expanded={isAssistantOpen() ? "true" : "false"}
              onClick={() => setAssistantOpen(!isAssistantOpen())}
            >
              Assistant
            </Button>
          </header>
          <SplitView.Root
            open={isAssistantOpen()}
            style={{ "--culmen-split-view-list-size": "calc(100% - 24rem)" }}
          >
            <SplitView.List>
              <Switch>
                <Match when={route().page === "orders"}>
                  <OrdersPage />
                </Match>
                <Match when={route().page === "customers"}>
                  <CustomersPage />
                </Match>
                <Match when={route().page === "order"}>
                  <Show when={order()} fallback={<Missing what="Order" />}>
                    {(open) => <OrderPage order={open()} />}
                  </Show>
                </Match>
                <Match when={route().page === "customer"}>
                  <Show when={customer()} fallback={<Missing what="Customer" />}>
                    {(open) => <CustomerPage customer={open()} />}
                  </Show>
                </Match>
              </Switch>
            </SplitView.List>
            <Show when={isAssistantOpen()}>
              <SplitView.Detail>
                <AssistantPanel
                  onClose={() => {
                    setAssistantOpen(false);
                    assistantButton.focus();
                  }}
                />
              </SplitView.Detail>
            </Show>
          </SplitView.Root>
        </Sidebar.Inset>
      </Sidebar.Provider>
      <CommandPalette
        shortcut="mod+k"
        label="Go to a page or an order"
        items={[
          { value: "orders", label: "Orders", icon: packageIcon },
          { value: "customers", label: "Customers", icon: peopleIcon },
        ]}
        search={findOrders}
        onAction={(value) =>
          value === "orders" || value === "customers"
            ? go({ page: value })
            : go({ page: "order", id: value.slice("order/".length) })
        }
      />
      <Toaster side="bottom" align="center" />
    </AppShell.Root>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <DeskProvider>
        <Desk />
      </DeskProvider>
    </ThemeProvider>
  );
}
