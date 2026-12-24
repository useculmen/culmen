import "@culmen/css/conversation.css";
import { describeConversation } from "@culmen/conformance/conversation";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Conversation } from "./conversation.tsx";

const paragraphs = (texts: readonly string[]) =>
  texts.map((text, index) => <p key={index}>{text}</p>);

describeConversation(
  ({ children, class: className, ...props }, container) =>
    mount(
      <Conversation {...props} className={className}>
        {paragraphs(children)}
      </Conversation>,
      container,
    ),
  ({ children, class: _class, ...props }, container) => {
    let turns = children;
    const { dispose, set } = mountWith(
      turns,
      (shown) => <Conversation {...props}>{paragraphs(shown)}</Conversation>,
      container,
    );
    return {
      dispose,
      append: async (text) => {
        turns = [...turns, text];
        set(turns);
      },
    };
  },
);
