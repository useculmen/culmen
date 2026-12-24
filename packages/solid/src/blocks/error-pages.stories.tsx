import "@culmen/css/app-shell.css";
import "@culmen/css/breadcrumb.css";
import "@culmen/css/button.css";
import "@culmen/css/button-link.css";
import "@culmen/css/empty.css";
import "@culmen/css/icon.css";
import "@culmen/css/link.css";
import "@culmen/css/scene.css";
import "@culmen/css/text.css";
import { errorScene, noAccessScene, notFoundScene, offlineScene } from "@culmen/icons/scenes";
import type { JSX } from "@solidjs/web";
import { createSignal, type ParentProps } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AppShell } from "../app-shell/app-shell.tsx";
import { Breadcrumb } from "../breadcrumb/breadcrumb.tsx";
import { Button } from "../button/button.tsx";
import { ButtonLink } from "../button-link/button-link.tsx";
import { Empty } from "../empty/empty.tsx";
import { Icon } from "../icon/icon.tsx";
import { Link } from "../link/link.tsx";
import { Scene } from "../scene/scene.tsx";
import { Text } from "../text/text.tsx";

const page = {
  "box-sizing": "border-box",
  "min-block-size": "100dvh",
  padding: "1rem clamp(1rem, 4vw, 2rem)",
  display: "grid",
  "grid-template-rows": "auto minmax(0, 1fr) auto",
  "justify-items": "center",
  background: "var(--culmen-color-bg-canvas)",
} as const;

function Page(props: { children: JSX.Element; note?: JSX.Element }) {
  return (
    <div style={page}>
      <header style={{ "justify-self": "start" }}>
        <Link href="#home">Fieldnotes</Link>
      </header>
      <main style={{ "align-self": "center" }}>{props.children}</main>
      <footer>
        <Text size="sm" tone="muted">
          {props.note}
        </Text>
      </footer>
    </div>
  );
}

const line = { margin: 0, "min-block-size": "1.5rem", "text-align": "center" } as const;

function Said(props: ParentProps) {
  return (
    <Text as="p" role="status" size="sm" style={line}>
      {props.children}
    </Text>
  );
}

function NotFound() {
  return (
    <Page>
      <Empty
        headingLevel={1}
        media={<Scene scene={notFoundScene} />}
        title="This page does not exist"
        description="The address may have a typing mistake, or the page was moved or deleted."
        actions={
          <>
            <ButtonLink href="#home">Go to the home page</ButtonLink>
            <ButtonLink href="#search" variant="outline" startIcon="search">
              Search
            </ButtonLink>
          </>
        }
      />
    </Page>
  );
}

function ServerError() {
  const [tries, setTries] = createSignal(0);
  return (
    <Page
      note={
        <>
          Error code <code style={{ "user-select": "all" }}>7F3K-29QD</code>
        </>
      }
    >
      <Empty
        headingLevel={1}
        media={<Scene scene={errorScene} />}
        title="Something went wrong on our side"
        description="We know about it and are working on it. Try again in a few minutes."
        actions={
          <>
            <Button startIcon="refresh" onClick={() => setTries((count) => count + 1)}>
              Try again
            </Button>
            <ButtonLink href="#status" variant="outline">
              See the service status
            </ButtonLink>
          </>
        }
      />
      <Said>
        {tries() === 0
          ? ""
          : `Still not working after ${tries()} more ${tries() === 1 ? "try" : "tries"}.`}
      </Said>
    </Page>
  );
}

function NoAccess() {
  const [isAsked, setIsAsked] = createSignal(false);
  return (
    <Page
      note={
        <>
          You are signed in as mara@example.com. <Link href="#switch">Use another account</Link>
        </>
      }
    >
      <Empty
        headingLevel={1}
        media={<Scene scene={noAccessScene} />}
        title="You cannot open this page"
        description="Only people that Theo Lind has added can see it. You can ask Theo to add you."
        actions={
          <>
            <Button onClick={() => setIsAsked((asked) => !asked)}>
              {isAsked() ? "Take back the request" : "Ask for access"}
            </Button>
            <ButtonLink href="#home" variant="outline">
              Go to the home page
            </ButtonLink>
          </>
        }
      />
      <Said>{isAsked() ? "Theo has your request. You get an email with the answer." : ""}</Said>
    </Page>
  );
}

function Offline() {
  const [isTried, setIsTried] = createSignal(false);
  return (
    <Page>
      <Empty
        headingLevel={1}
        media={<Scene scene={offlineScene} />}
        title="You are offline"
        description="What you wrote is kept on this device. The page opens by itself once you are back online."
        actions={
          <Button startIcon="refresh" onClick={() => setIsTried(true)}>
            Try now
          </Button>
        }
      />
      <Said>{isTried() ? "There is still no connection." : ""}</Said>
    </Page>
  );
}

function Maintenance() {
  return (
    <Page note="Planned work, December 28, 14:00 to 16:00 UTC">
      <Empty
        headingLevel={1}
        media={<Icon icon="tool" decorative />}
        title="We are back at 16:00 UTC"
        description="We are moving to faster servers. Your notes are safe, and nothing is lost."
        actions={
          <ButtonLink href="#status" variant="outline">
            See the service status
          </ButtonLink>
        }
      />
    </Page>
  );
}

function MissingRecord() {
  return (
    <AppShell.Root>
      <div style={{ padding: "var(--culmen-space-4)" }}>
        <Breadcrumb.Root>
          <Breadcrumb.Item href="#projects">Projects</Breadcrumb.Item>
          <Breadcrumb.Item current>Not found</Breadcrumb.Item>
        </Breadcrumb.Root>
        <AppShell.Main style={{ "padding-block-start": "var(--culmen-space-12)" }}>
          <Empty
            headingLevel={1}
            media={<Scene scene={notFoundScene} />}
            title="This project is not here"
            description="It was deleted, or you no longer have access. Deleted projects stay in the archive for 30 days."
            actions={
              <>
                <ButtonLink href="#projects">See all projects</ButtonLink>
                <ButtonLink href="#archive" variant="outline">
                  Open the archive
                </ButtonLink>
              </>
            }
          />
        </AppShell.Main>
      </div>
    </AppShell.Root>
  );
}

const meta = {
  title: "Blocks/Error pages",
  parameters: {
    screenshot: { width: 1024, height: 640 },
    layout: "fullscreen",
    docs: { story: { height: "40rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const NotFoundPage: Story = { render: () => <NotFound /> };

export const ServerErrorPage: Story = { render: () => <ServerError /> };

export const NoAccessPage: Story = { render: () => <NoAccess /> };

export const OfflinePage: Story = { render: () => <Offline /> };

export const MaintenancePage: Story = { render: () => <Maintenance /> };

export const MissingRecordInApp: Story = { render: () => <MissingRecord /> };
