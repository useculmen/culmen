import "@culmen/css/button.css";
import "@culmen/css/empty.css";
import { Button } from "@culmen/react/button";
import { Empty } from "@culmen/react/empty";
import { useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { focusHeading } from "./help/focus.ts";
import { PageButton } from "./links.tsx";

export function Notice(props: { title: string; description: string; children: ReactNode }) {
  return (
    <Empty.Root>
      <Empty.Title level={1}>{props.title}</Empty.Title>
      <Empty.Description>{props.description}</Empty.Description>
      <Empty.Actions>{props.children}</Empty.Actions>
    </Empty.Root>
  );
}

export function NotFound() {
  return (
    <Notice
      title="Page not found"
      description="The page may have moved. Search the articles to find it."
    >
      <PageButton to="/">Show the articles</PageButton>
    </Notice>
  );
}

export function LoadError() {
  const router = useRouter();
  return (
    <Notice
      title="This page did not load"
      description="Check your connection, then try again. If it still fails, the fault is on our side."
    >
      <Button onClick={() => void router.invalidate().then(focusHeading)}>Try again</Button>
      <PageButton to="/" variant="outline">
        Show the articles
      </PageButton>
    </Notice>
  );
}
