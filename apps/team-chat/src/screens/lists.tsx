import "@culmen/css/avatar.css";
import "@culmen/css/empty.css";
import "@culmen/css/link-list.css";
import "@culmen/css/notification-center.css";
import { Avatar } from "@culmen/react/avatar";
import { Empty } from "@culmen/react/empty";
import { LinkList } from "@culmen/react/link-list";
import { NotificationCenter } from "@culmen/react/notification-center";
import { Sidebar } from "@culmen/react/sidebar";
import type { LinkPressDetails } from "@culmen/core/engines/notifications";
import type { ReactNode } from "react";
import { plain, type Found, type Where } from "../chat/chat.ts";
import { personIn, useChat, useChatState, useLinkTo, usePerson } from "../chat/use-chat.ts";

const clock = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
});

const { timeZone } = new Intl.DateTimeFormat().resolvedOptions();

const usePlaceName = () => {
  const places = useChatState((state) => state.places);
  return (where: Where) => {
    const place = places.find(({ id }) => id === where.place);
    return place?.kind === "channel" ? `in #${place.name}` : "to you";
  };
};

function FoundLink({ found: { where, entry } }: { found: Found }) {
  const { name } = usePerson(entry.author);
  const nameOf = usePlaceName();
  return (
    <LinkList.Item className="found" {...useLinkTo()(where)}>
      <span className="found-face" aria-hidden="true">
        <Avatar name={name} />
      </span>
      <span className="found-title">
        {name} wrote {nameOf(where)}
      </span>
      <span className="found-time">{clock.format(entry.time)}</span>
      <span className="found-text">{plain(entry.text)}</span>
    </LinkList.Item>
  );
}

function Screen(props: { title: string; children: ReactNode }) {
  return (
    <div className="screen">
      <header className="bar">
        <Sidebar.Trigger />
        <h1>{props.title}</h1>
      </header>
      {props.children}
    </div>
  );
}

const happened = { mention: "mentioned you", reply: "replied to you" };

export function ActivityList() {
  const chat = useChat();
  const linkTo = useLinkTo();
  const nameOf = usePlaceName();
  const { activity, people } = useChatState((state) => state);
  const link = (id: string) => linkTo(activity.find((item) => item.id === id)!.where);
  const items = activity.map(({ id, kind, unread, where, entry }) => {
    const { name, isAgent } = personIn(people, entry.author);
    const by = { kind: isAgent ? "agent" : "person", id: entry.author, name } as const;
    const title = `${name} ${happened[kind]} ${nameOf(where)}`;
    const time = new Date(entry.time).toISOString();
    return {
      id,
      title,
      description: plain(entry.text),
      time,
      isUnread: unread,
      by,
      href: link(id).href,
    };
  });
  const open = (id: string, { event }: LinkPressDetails) => {
    chat.markSeen(id);
    link(id).onClick(event);
  };
  return (
    <Screen title="Activity">
      <div className="scroll">
        <NotificationCenter.List
          label="Mentions and replies"
          items={items}
          empty="Mentions of you and replies to you show here."
          timeZone={timeZone}
          onOpen={open}
        />
      </div>
    </Screen>
  );
}

export function SavedList() {
  const saved = useChatState((state) => state.saved);
  return (
    <Screen title="Saved">
      {saved.length > 0 ? (
        <div className="scroll">
          <LinkList.Root aria-label="Saved">
            {saved.map((found) => (
              <FoundLink key={found.entry.id} found={found} />
            ))}
          </LinkList.Root>
        </div>
      ) : (
        <div className="center">
          <Empty
            headingLevel={2}
            title="Nothing saved yet"
            description="Press Save on a message to keep it here."
          />
        </div>
      )}
    </Screen>
  );
}
