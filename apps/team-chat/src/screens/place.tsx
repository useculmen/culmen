import "@culmen/css/avatar.css";
import "@culmen/css/avatar-group.css";
import "@culmen/css/button.css";
import "@culmen/css/empty.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/message-feed.css";
import "@culmen/css/split-view.css";
import { notificationIcon, notificationOffIcon } from "@culmen/icons";
import { AvatarGroup } from "@culmen/react/avatar-group";
import { Button } from "@culmen/react/button";
import { Empty } from "@culmen/react/empty";
import { IconButton } from "@culmen/react/icon-button";
import { MessageFeed } from "@culmen/react/message-feed";
import { Sidebar } from "@culmen/react/sidebar";
import { SplitView } from "@culmen/react/split-view";
import { toast } from "@culmen/react/toast";
import { useCallback, useEffect, useEffectEvent, useState } from "react";
import type { Entry } from "../chat/chat.ts";
import { nothingYet } from "../chat/store.ts";
import {
  personIn,
  useChat,
  useChatState,
  useDescribe,
  useJump,
  useQuiet,
  useWhere,
} from "../chat/use-chat.ts";
import { focusOn, headingOnScreen } from "../focus.ts";
import { Composer } from "./composer.tsx";
import { EntryMessage } from "./entry-message.tsx";
import { Thread } from "./thread.tsx";

const keyOf = (entry: Entry) => entry.id;
const timeOf = (entry: Entry) => entry.time;

function PlaceBar(props: { place: string; isQuiet: boolean; onQuiet: (isQuiet: boolean) => void }) {
  const place = useChatState(({ places }) => places.find(({ id }) => id === props.place)!);
  const people = useChatState((state) => state.people);
  return (
    <header className="bar">
      <Sidebar.Trigger />
      <h1>{place.kind === "channel" ? `# ${place.name}` : place.name}</h1>
      <p className="topic">{place.topic}</p>
      {place.kind === "channel" && (
        <AvatarGroup
          aria-label={`People in ${place.name}`}
          size="sm"
          people={place.people.map((id) => personIn(people, id))}
        />
      )}
      <IconButton
        icon={props.isQuiet ? notificationOffIcon : notificationIcon}
        aria-label="Read new messages aloud"
        aria-pressed={!props.isQuiet}
        onClick={() => props.onQuiet(!props.isQuiet)}
      />
    </header>
  );
}

export function useOlderUntil(place: string, isMissing: boolean, onGone: () => void) {
  const chat = useChat();
  const { hasOlder, status, entries } =
    useChatState(({ messages }) => messages[place]) ?? nothingYet;
  const count = entries.length;
  const lookFurther = useEffectEvent(() => {
    if (hasOlder) return chat.load(place);
    onGone();
    toast.info("That message is not here any more.");
  });
  useEffect(() => {
    if (isMissing && status === "done" && count >= 0) lookFurther();
  }, [isMissing, status, count]);
}

export function useTryAgain(place: string) {
  const chat = useChat();
  return () => {
    focusOn(headingOnScreen());
    chat.load(place);
  };
}

function Channel({ place }: { place: string }) {
  const chat = useChat();
  const [{ thread, message }] = useWhere();
  const { entries, hasOlder, status } =
    useChatState(({ messages }) => messages[place]) ?? nothingYet;
  const connection = useChatState((state) => state.connection);
  const name = useChatState(({ places }) => places.find(({ id }) => id === place)!.name);
  const from = useChatState(({ unread }) => unread[place]?.from);
  const [unreadFrom, setUnreadFrom] = useState(from);
  if (from !== undefined && from !== unreadFrom) setUnreadFrom(from);
  const [isQuiet, setQuiet] = useQuiet();
  const describe = useDescribe();
  const [jumpTo, setJumpTo] = useJump(thread ? undefined : message);
  const tryAgain = useTryAgain(place);
  const isMissing = jumpTo !== undefined && !entries.some(({ id }) => id === jumpTo);
  useOlderUntil(place, isMissing, () => setJumpTo(undefined));
  const row = useCallback(
    (entry: Entry, before: Entry | undefined) => (
      <EntryMessage place={place} entry={entry} before={before} canOpenThread />
    ),
    [place],
  );

  return (
    <section className="screen" aria-label={name}>
      <PlaceBar place={place} isQuiet={isQuiet} onQuiet={setQuiet} />
      {entries.length === 0 && status !== "loading" ? (
        <div className="center">
          {status === "failed" ? (
            <Empty
              headingLevel={2}
              title="The messages did not load"
              description="Check your connection, then try again."
              actions={<Button onClick={tryAgain}>Try again</Button>}
            />
          ) : (
            <Empty
              headingLevel={2}
              title="No messages yet"
              description={`Write the first one to ${name}.`}
            />
          )}
        </div>
      ) : (
        <div className="feed">
          {status === "failed" && (
            <p className="problem" role="status">
              Earlier messages did not load.
              <Button size="sm" variant="outline" onClick={tryAgain}>
                Try again
              </Button>
            </p>
          )}
          <MessageFeed
            className="messages"
            aria-label={`Messages in ${name}`}
            items={entries}
            itemKey={keyOf}
            time={timeOf}
            describe={describe}
            announce={!isQuiet}
            unreadFrom={unreadFrom}
            jumpTo={jumpTo}
            onJump={() => setJumpTo(undefined)}
            loading={status === "loading"}
            onStartReached={hasOlder ? () => chat.load(place) : undefined}
            connection={connection}
          >
            {row}
          </MessageFeed>
        </div>
      )}
      <Composer at={{ place }} label={`Message ${name}`} onSent={setJumpTo} />
    </section>
  );
}

export function PlaceScreen({ place }: { place: string }) {
  const chat = useChat();
  const [{ thread }] = useWhere();
  useEffect(() => {
    const hide = chat.show(place);
    const seen = () => chat.readIfSeen(place);
    document.addEventListener("visibilitychange", seen);
    return () => {
      hide();
      document.removeEventListener("visibilitychange", seen);
    };
  }, [chat, place]);
  return (
    <SplitView.Root className="place" open={thread !== undefined}>
      <SplitView.List>
        <Channel place={place} />
      </SplitView.List>
      {thread !== undefined && (
        <SplitView.Detail>
          <Thread key={thread} place={place} thread={thread} />
        </SplitView.Detail>
      )}
    </SplitView.Root>
  );
}
