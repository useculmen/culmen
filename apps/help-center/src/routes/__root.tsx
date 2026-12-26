import "@culmen/tokens/theme.css";
import "@culmen/css/link.css";
import "@culmen/css/toast.css";
import "../app.css";
import { Toaster } from "@culmen/react/toast";
import { createRootRoute, HeadContent, Outlet, Scripts, useRouter } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { AssistantProvider } from "../help/assistant.tsx";
import { focusHeading } from "../help/focus.ts";
import { PageLink } from "../links.tsx";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Help center" },
    ],
  }),
  shellComponent: Page,
  component: Screens,
});

function Screens() {
  const router = useRouter();
  useEffect(
    () =>
      router.subscribe("onRendered", ({ fromLocation, pathChanged }) => {
        if (fromLocation && pathChanged) focusHeading();
      }),
    [router],
  );
  return (
    <AssistantProvider>
      <Outlet />
    </AssistantProvider>
  );
}

function Page(props: { children: ReactNode }) {
  return (
    <html lang="en" className="culmen">
      <head>
        <HeadContent />
      </head>
      <body>
        <header className="bar">
          <PageLink className="home" to="/">
            Help center
          </PageLink>
          <nav aria-label="Pages">
            <PageLink to="/ask">Ask</PageLink>
            <PageLink to="/contact">Contact us</PageLink>
            <PageLink to="/sign-in">Sign in</PageLink>
          </nav>
        </header>
        <main>{props.children}</main>
        <Toaster side="bottom" align="end" />
        <Scripts />
      </body>
    </html>
  );
}
