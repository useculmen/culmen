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
  const rest = omit(props, "turns");
  const dispose = render(
    () => (
      <MessageFeed {...rest} items={turns()} itemKey={(turn) => turn.id}>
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
  };
});
