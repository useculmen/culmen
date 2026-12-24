import "@culmen/css/avatar.css";
import "@culmen/css/empty.css";
import "@culmen/css/link-list.css";
import { Avatar } from "@culmen/react/avatar";
import { Empty } from "@culmen/react/empty";
import { LinkList } from "@culmen/react/link-list";
import { Sidebar } from "@culmen/react/sidebar";
import type { ReactNode } from "react";
import { plain, type Found } from "../chat/chat.ts";
import { useChat, useChatState, useLinkTo, usePerson } from "../chat/use-chat.ts";

const time = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
});

function FoundLink(props: { found: Found; what: string; unread?: boolean; onOpen?: () => void }) {
  const { where, entry } = props.found;
  const { name } = usePerson(entry.author);
  const place = useChatState(({ places }) => places.find(({ id }) => id === where.place));
  const { href, onClick } = useLinkTo()(where);
  return (
    <LinkList.Item
      className="found"
      href={href}
      onClick={(event) => {
        props.onOpen?.();
        onClick(event);
      }}
    >
      <span className="found-face" aria-hidden="true">
        <Avatar name={name} />
      </span>
      <span className="found-title" data-unread={props.unread ? "" : undefined}>
        {name} {props.what} {place?.kind === "channel" ? `in #${place.name}` : "to you"}
        {props.unread && ", unread"}
      </span>
      <span className="found-time">{time.format(entry.time)}</span>
      <span className="found-text">{plain(entry.text)}</span>
    </LinkList.Item>
  );
}

function List(props: { title: string; empty: string; hint: string; children: ReactNode[] }) {
  return (
    <div className="screen">
      <header className="bar">
        <Sidebar.Trigger />
        <h1>{props.title}</h1>
      </header>
      {props.children.length > 0 ? (
        <div className="scroll">
          <LinkList.Root aria-label={props.title}>{props.children}</LinkList.Root>
        </div>
      ) : (
        <div className="center">
          <Empty headingLevel={2} title={props.empty} description={props.hint} />
        </div>
      )}
    </div>
  );
}

const happened = { mention: "mentioned you", reply: "replied to you" };

export function ActivityList() {
  const chat = useChat();
  const activity = useChatState((state) => state.activity);
  return (
    <List title="Activity" empty="Nothing new" hint="Mentions of you and replies to you show here.">
      {activity.map((item) => (
        <FoundLink
          key={item.id}
          found={item}
          what={happened[item.kind]}
          unread={item.unread}
          onOpen={() => chat.markSeen(item.id)}
        />
      ))}
    </List>
  );
}

export function SavedList() {
  const saved = useChatState((state) => state.saved);
  return (
    <List title="Saved" empty="Nothing saved yet" hint="Press Save on a message to keep it here.">
      {saved.map((found) => (
        <FoundLink key={found.entry.id} found={found} what="wrote" />
      ))}
    </List>
  );
}
