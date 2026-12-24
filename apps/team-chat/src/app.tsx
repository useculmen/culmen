import "@culmen/css/button.css";
import "@culmen/css/empty.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/spinner.css";
import "@culmen/css/toast.css";
import { Button } from "@culmen/react/button";
import { Empty } from "@culmen/react/empty";
import { Sidebar } from "@culmen/react/sidebar";
import { Spinner } from "@culmen/react/spinner";
import { Toaster } from "@culmen/react/toast";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Where } from "./chat/chat.ts";
import type { ChatService } from "./chat/service.ts";
import { createChat, type Chat } from "./chat/store.ts";
import {
  ChatContext,
  useChatState,
  useWhere,
  useWhereInUrl,
  WhereContext,
} from "./chat/use-chat.ts";
import { focusOn, headingOnScreen, isFocusLost, messageRow } from "./focus.ts";
import { ActivityList, SavedList } from "./screens/lists.tsx";
import { Places } from "./screens/places.tsx";
import { PlaceScreen } from "./screens/place.tsx";
import { Search } from "./screens/search.tsx";

function Screen() {
  const [{ place }] = useWhere();
  const isKnown = useChatState(({ places }) => places.some(({ id }) => id === place));
  if (place === "activity") return <ActivityList />;
  if (place === "saved") return <SavedList />;
  if (isKnown) return <PlaceScreen key={place} place={place} />;
  return (
    <div className="center">
      <Empty
        headingLevel={1}
        title="This conversation is not here"
        description="It may be gone, or you may not be in it. Choose another one from the list."
        actions={<Sidebar.Trigger />}
      />
    </div>
  );
}

function Title() {
  const [{ place }] = useWhere();
  const name = useChatState(({ places }) => places.find(({ id }) => id === place)?.name ?? place);
  const unread = useChatState((state) =>
    Object.values(state.unread).reduce((sum, each) => sum + (each?.count ?? 0), 0),
  );
  useEffect(() => {
    document.title = `${unread > 0 ? `(${unread}) ` : ""}${name} · Team chat`;
  }, [name, unread]);
  return null;
}

function useFocusAfterMove({ place, thread }: Where) {
  const last = useRef({ place, thread });
  useEffect(() => {
    const before = last.current;
    last.current = { place, thread };
    if (before.place === place && before.thread === thread) return;
    if (thread) return focusOn(headingOnScreen());
    if (!isFocusLost()) return;
    const row = before.place === place && before.thread ? messageRow(before.thread) : null;
    focusOn(row ?? headingOnScreen());
  }, [place, thread]);
}

function Team({ wasRetried }: { wasRetried: boolean }) {
  const [isSearching, setSearching] = useState(false);
  const [where, go] = useWhereInUrl();
  useFocusAfterMove(where);
  useEffect(() => {
    if (wasRetried) focusOn(headingOnScreen());
  }, [wasRetried]);
  const shared = useMemo(() => [where, go] as const, [where, go]);
  return (
    <WhereContext value={shared}>
      <Title />
      <Sidebar.Provider>
        <Places onSearch={() => setSearching(true)} />
        <Sidebar.Inset>
          <Screen />
        </Sidebar.Inset>
        <Search open={isSearching} onOpenChange={setSearching} />
      </Sidebar.Provider>
    </WhereContext>
  );
}

function Start(props: { service: ChatService; wasRetried: boolean; onRetry: () => void }) {
  const { service, wasRetried, onRetry } = props;
  const [chat, setChat] = useState<Chat>();
  const [hasFailed, setFailed] = useState(false);
  useEffect(() => {
    let isCurrent = true;
    let stop: (() => void) | undefined;
    service.start().then(
      (start) => {
        if (!isCurrent) return;
        const made = createChat(service, start);
        stop = made.connect();
        setChat(made);
      },
      () => isCurrent && setFailed(true),
    );
    return () => {
      isCurrent = false;
      stop?.();
    };
  }, [service]);

  if (chat)
    return (
      <ChatContext value={chat}>
        <Team wasRetried={wasRetried} />
      </ChatContext>
    );
  return (
    <main className="center">
      {hasFailed ? (
        <Empty
          headingLevel={1}
          title="Team chat did not load"
          description="Check your connection, then try again."
          actions={<Button onClick={onRetry}>Try again</Button>}
        />
      ) : (
        <Spinner label="Loading team chat" />
      )}
    </main>
  );
}

export function App({ service }: { service: ChatService }) {
  const [attempt, setAttempt] = useState(0);
  return (
    <>
      <Start
        key={attempt}
        service={service}
        wasRetried={attempt > 0}
        onRetry={() => setAttempt((count) => count + 1)}
      />
      <Toaster className="toaster" />
    </>
  );
}
