import "@culmen/css/conversation.css";
import "@culmen/css/message-feed.css";
import { describeMessageFeed } from "@culmen/conformance/message-feed";
import { render } from "@solidjs/web";
import { createSignal, flush, omit } from "solid-js";
import { MessageFeed } from "./message-feed.tsx";

describeMessageFeed((props, container) => {
  const [turns, setTurns] = createSignal(
    props.turns.map((text, index) => ({ id: String(index), text })),
  );
  const [jumpTo, setJumpTo] = createSignal(props.jumpTo);
  const [loading, setLoading] = createSignal(props.loading ?? false);
  const [loadFailed, setLoadFailed] = createSignal(props.loadFailed ?? false);
  const rest = omit(props, "turns", "jumpTo", "loading", "loadFailed", "onStartReached");
  const [ask, setAsk] = createSignal(true);
  const dispose = render(
    () => (
      <MessageFeed
        {...rest}
        items={turns()}
        itemKey={(turn) => turn.id}
        jumpTo={jumpTo()}
        loading={loading()}
        loadFailed={loadFailed()}
        onStartReached={ask() ? props.onStartReached : undefined}
      >
        {(turn) => <p style={{ margin: 0 }}>{turn().text}</p>}
      </MessageFeed>
    ),
    container,
  );
  flush();
  return {
    dispose,
    append: async (text) => {
      setTurns((current) => [...current, { id: String(current.length), text }]);
      flush();
    },
    prepend: async (texts) => {
      setTurns((current) => [
        ...texts.map((text, index) => ({ id: `${current.length} ${index}`, text })),
        ...current,
      ]);
      flush();
    },
    rewriteLast: async (text) => {
      setTurns((current) => [...current.slice(0, -1), { ...current.at(-1)!, text }]);
      flush();
    },
    setLoading: async (next, failed = false) => {
      setLoading(next);
      setLoadFailed(failed);
      flush();
    },
    stopAsking: async () => {
      setAsk(false);
      flush();
    },
    jumpTo: async (key) => {
      setJumpTo(key);
      flush();
    },
  };
});
