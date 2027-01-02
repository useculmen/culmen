import { closeIcon } from "@culmen/icons";
import { Button } from "@culmen/react/button";
import { Empty } from "@culmen/react/empty";
import { IconButton } from "@culmen/react/icon-button";
import { MessageFeed } from "@culmen/react/message-feed";
import { useCallback, useMemo } from "react";
import type { Entry } from "../chat/chat.ts";
import { nothingYet } from "../chat/store.ts";
import { useChatState, useDescribe, useJump, useQuiet, useWhere } from "../chat/use-chat.ts";
import { Composer } from "./composer.tsx";
import { EntryMessage } from "./entry-message.tsx";
import { useOlderUntil, useTryAgain } from "./loading.ts";

const keyOf = (entry: Entry) => entry.id;

const nothing: readonly Entry[] = [];

export function Thread({ place, thread }: { place: string; thread: string }) {
  const [{ message }, go] = useWhere();
  const { entries, status } = useChatState(({ messages }) => messages[place]) ?? nothingYet;
  const first = entries.find(({ id }) => id === thread);
  const items = useMemo(() => (first ? [first, ...(first.replies ?? [])] : nothing), [first]);
  const [isQuiet] = useQuiet();
  const describe = useDescribe();
  const [jumpTo, setJumpTo] = useJump(message);
  const tryAgain = useTryAgain(place);
  const close = () => go({ place });
  const isMissing =
    first === undefined || (jumpTo !== undefined && !items.some(({ id }) => id === jumpTo));
  useOlderUntil(place, first === undefined, close);
  if (first && isMissing) setJumpTo(undefined);
  const row = useCallback(
    (entry: Entry, before: Entry | undefined) => (
      <EntryMessage
        place={place}
        thread={entry.id === thread ? undefined : thread}
        entry={entry}
        before={before?.id === thread ? undefined : before}
      />
    ),
    [place, thread],
  );

  return (
    <section className="screen thread" aria-label="Thread">
      <header className="bar">
        <h2>Thread</h2>
        <IconButton icon={closeIcon} aria-label="Close the thread" onClick={close} />
      </header>
      {first === undefined && status === "failed" ? (
        <div className="center">
          <Empty
            headingLevel={3}
            title="The thread did not load"
            description="Check your connection, then try again."
            actions={<Button onClick={tryAgain}>Try again</Button>}
          />
        </div>
      ) : (
        <MessageFeed
          className="messages"
          aria-label="Messages in the thread"
          items={items}
          itemKey={keyOf}
          describe={describe}
          announce={!isQuiet}
          jumpTo={jumpTo}
          onJump={() => setJumpTo(undefined)}
          status={first === undefined ? "running" : "done"}
        >
          {row}
        </MessageFeed>
      )}
      {first && <Composer at={{ place, thread }} label="Reply in the thread" onSent={setJumpTo} />}
    </section>
  );
}
