import "@culmen/css/conversation.css";
import { describeConversation } from "@culmen/conformance/conversation";
import { render } from "@solidjs/web";
import { createSignal, flush, For, omit } from "solid-js";
import { Conversation } from "./conversation.tsx";

describeConversation(
  (props, container) => {
    const rest = omit(props, "children");
    const dispose = render(
      () => (
        <Conversation {...rest}>
          <For each={props.children}>{(text) => <p>{text}</p>}</For>
        </Conversation>
      ),
      container,
    );
    flush();
    return dispose;
  },
  (props, container) => {
    const [turns, setTurns] = createSignal<readonly string[]>(props.children);
    const rest = omit(props, "children");
    const dispose = render(
      () => (
        <Conversation {...rest}>
          <For each={turns()}>{(text) => <p>{text}</p>}</For>
        </Conversation>
      ),
      container,
    );
    flush();
    return {
      dispose,
      append: async (text) => {
        setTurns((current) => [...current, text]);
        flush();
      },
    };
  },
);
