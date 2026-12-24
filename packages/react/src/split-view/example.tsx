"use client";

import "@culmen/css/button.css";
import "@culmen/css/heading.css";
import "@culmen/css/link-list.css";
import "@culmen/css/split-view.css";
import "@culmen/css/text.css";
import { useState } from "react";
import { Button } from "../button/index.ts";
import { Heading } from "../heading/index.ts";
import { LinkList } from "../link-list/index.ts";
import { Text } from "../text/index.ts";
import { SplitView } from "./index.ts";

const threads = [
  { id: "launch", subject: "Launch date", body: "Can we ship it on Thursday?" },
  { id: "invoice", subject: "Invoice 2041 is ready", body: "It is due on the 30th." },
];

export function Example() {
  const [openId, setOpenId] = useState<string | null>("launch");
  const thread = threads.find(({ id }) => id === openId);
  return (
    <SplitView.Root open={thread !== undefined}>
      <SplitView.List>
        <LinkList.Root aria-label="Conversations">
          {threads.map((entry) => (
            <LinkList.Item
              key={entry.id}
              href={`#${entry.id}`}
              current={openId === entry.id}
              onClick={() => setOpenId(entry.id)}
            >
              {entry.subject}
            </LinkList.Item>
          ))}
        </LinkList.Root>
      </SplitView.List>
      <SplitView.Detail>
        {thread ? (
          <>
            <Heading level={2}>{thread.subject}</Heading>
            <Text>{thread.body}</Text>
            <Button variant="outline" onClick={() => setOpenId(null)}>
              Back to the list
            </Button>
          </>
        ) : (
          <Text tone="muted">No conversation open.</Text>
        )}
      </SplitView.Detail>
    </SplitView.Root>
  );
}
