import "@culmen/css/conversation.css";
import "@culmen/css/conversation-window.css";
import { describeConversationWindow } from "@culmen/conformance/conversation-window";
import { render } from "@solidjs/web";
import { createSignal, flush, omit } from "solid-js";
import { ConversationWindow } from "./conversation-window.tsx";

describeConversationWindow((props, container) => {
  const [turns, setTurns] = createSignal(props.turns.map((text, index) => ({ id: index, text })));
  const rest = omit(props, "turns");
  const dispose = render(
    () => (
      <ConversationWindow {...rest} items={turns()} itemKey={(turn) => String(turn.id)}>
        {(turn) => <p style={{ margin: 0 }}>{turn.text}</p>}
      </ConversationWindow>
    ),
    container,
  );
  flush();
  return {
    dispose,
    append: async (text) => {
      setTurns((current) => [...current, { id: current.length, text }]);
      flush();
    },
  };
});
